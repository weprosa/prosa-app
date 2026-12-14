import { AppState } from 'react-native';

import { api, ApiError } from '@/lib/api/client';
import { env } from '@/lib/env';
import {
  buildPusherUrl,
  classifyPusherError,
  getReconnectDelay,
  parsePusherMessage,
  type PusherMessage,
  type RealtimeEvent,
  type RealtimeStatus,
  type ReconnectAction,
} from '@/lib/realtime/protocol';

type Timer = ReturnType<typeof setTimeout>;
type RealtimeListener = (event: RealtimeEvent) => void;

type Connection = {
  socket: WebSocket;
  controller: AbortController;
  established: boolean;
  subscribeSent: boolean;
  subscribed: boolean;
  activityTimeoutMs: number;
  deadlineTimer: Timer | null;
  activityTimer: Timer | null;
  pongTimer: Timer | null;
};

type RealtimeSession = {
  generation: number;
  userId: number;
  channel: string;
  url: string;
  paused: boolean;
  halted: boolean;
  retryAttempt: number;
  retryTimer: Timer | null;
  connection: Connection | null;
  appStateSubscription: ReturnType<typeof AppState.addEventListener> | null;
};

const CONNECTION_TIMEOUT_MS = 20_000;
const SUBSCRIPTION_TIMEOUT_MS = 30_000;
const PONG_TIMEOUT_MS = 30_000;
const MAX_ACTIVITY_TIMEOUT_MS = 120_000;
const listeners = new Set<RealtimeListener>();
const statusListeners = new Set<() => void>();
let generation = 0;
let currentSession: RealtimeSession | null = null;
let status: RealtimeStatus = env.pusherKey?.trim() ? 'offline' : 'disabled';

function setStatus(nextStatus: RealtimeStatus): void {
  if (status === nextStatus) return;
  status = nextStatus;
  for (const listener of statusListeners) {
    try {
      listener();
    } catch {
      // Um ouvinte não pode interromper a conexão nem os demais ouvintes.
    }
  }
}

function isCurrent(session: RealtimeSession): boolean {
  return currentSession === session && generation === session.generation;
}

function canConnect(session: RealtimeSession): boolean {
  return isCurrent(session) && !session.paused && !session.halted;
}

function isCurrentConnection(session: RealtimeSession, connection: Connection): boolean {
  return canConnect(session) && session.connection === connection;
}

function emit(session: RealtimeSession, event: RealtimeEvent): void {
  for (const listener of listeners) {
    if (!isCurrent(session) || session.paused) return;
    try {
      listener(event);
    } catch {
      // A conciliação de uma tela não pode impedir as outras de receber o evento.
    }
  }
}

function clearRetry(session: RealtimeSession): void {
  if (session.retryTimer !== null) clearTimeout(session.retryTimer);
  session.retryTimer = null;
}

function disconnect(session: RealtimeSession): void {
  const connection = session.connection;
  session.connection = null;
  if (!connection) return;
  for (const timer of [connection.deadlineTimer, connection.activityTimer, connection.pongTimer]) {
    if (timer !== null) clearTimeout(timer);
  }
  connection.controller.abort();
  const socket = connection.socket;
  socket.onopen = null;
  socket.onmessage = null;
  socket.onerror = null;
  socket.onclose = null;
  try {
    socket.close();
  } catch {
    // A limpeza também precisa funcionar se o transporte nativo já foi encerrado.
  }
}

function reconnect(session: RealtimeSession, action: ReconnectAction = 'retry'): void {
  if (!isCurrent(session)) return;
  clearRetry(session);
  disconnect(session);
  if (action === 'stop') session.halted = true;
  if (canConnect(session)) {
    const delay = action === 'retry-now' ? 0 : getReconnectDelay(session.retryAttempt);
    session.retryAttempt = Math.min(session.retryAttempt + 1, 5);
    session.retryTimer = setTimeout(() => {
      session.retryTimer = null;
      if (canConnect(session)) connect(session);
    }, delay);
  }
  setStatus('offline');
}

function send(
  session: RealtimeSession,
  connection: Connection,
  event: string,
  data: Record<string, unknown>,
): boolean {
  if (!isCurrentConnection(session, connection)) return false;
  try {
    if (connection.socket.readyState !== WebSocket.OPEN) {
      reconnect(session);
      return false;
    }
    connection.socket.send(JSON.stringify({ event, data }));
    return true;
  } catch {
    reconnect(session);
    return false;
  }
}

function resetActivity(session: RealtimeSession, connection: Connection): void {
  if (connection.activityTimer !== null) clearTimeout(connection.activityTimer);
  connection.activityTimer = null;
  // Tráfego comum não substitui o pong de uma verificação já em andamento.
  if (connection.pongTimer !== null) return;
  connection.activityTimer = setTimeout(() => {
    connection.activityTimer = null;
    if (!send(session, connection, 'pusher:ping', {})) return;
    connection.pongTimer = setTimeout(() => {
      if (isCurrentConnection(session, connection)) reconnect(session);
    }, PONG_TIMEOUT_MS);
  }, connection.activityTimeoutMs);
}

async function authorize(
  session: RealtimeSession,
  connection: Connection,
  socketId: string,
): Promise<void> {
  try {
    const payload = await api<unknown>('/v1/broadcasting/auth', {
      method: 'POST',
      body: { socket_id: socketId, channel_name: session.channel },
      signal: connection.controller.signal,
    });
    // A geração e a conexão são conferidas mesmo quando o cancelamento chegou tarde.
    if (!isCurrentConnection(session, connection)) return;
    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('auth' in payload) ||
      typeof payload.auth !== 'string' ||
      !payload.auth.trim()
    ) {
      reconnect(session, 'stop');
      return;
    }
    connection.subscribeSent = true;
    send(session, connection, 'pusher:subscribe', { channel: session.channel, auth: payload.auth });
  } catch (error) {
    if (!isCurrentConnection(session, connection)) return;
    if (error instanceof ApiError && error.status === 503) {
      session.halted = true;
      disconnect(session);
      setStatus('disabled');
      return;
    }
    reconnect(
      session,
      error instanceof ApiError && (error.status === 401 || error.status === 403)
        ? 'stop'
        : 'retry',
    );
  }
}

function handleMessage(
  session: RealtimeSession,
  connection: Connection,
  message: PusherMessage,
): void {
  switch (message.event) {
    case 'pusher:connection_established':
      if (connection.established) return;
      connection.established = true;
      connection.activityTimeoutMs = Math.min(
        MAX_ACTIVITY_TIMEOUT_MS,
        message.activityTimeout * 1000,
      );
      if (connection.deadlineTimer !== null) clearTimeout(connection.deadlineTimer);
      connection.deadlineTimer = setTimeout(() => {
        if (isCurrentConnection(session, connection)) reconnect(session);
      }, SUBSCRIPTION_TIMEOUT_MS);
      resetActivity(session, connection);
      void authorize(session, connection, message.socketId);
      return;
    case 'pusher:ping':
      send(session, connection, 'pusher:pong', {});
      return;
    case 'pusher:pong':
      if (connection.pongTimer !== null) clearTimeout(connection.pongTimer);
      connection.pongTimer = null;
      if (connection.established) resetActivity(session, connection);
      return;
    case 'pusher:error':
      reconnect(session, classifyPusherError(message.code));
      return;
    case 'pusher_internal:subscription_succeeded':
      if (
        message.channel !== session.channel ||
        !connection.subscribeSent ||
        connection.subscribed
      ) {
        return;
      }
      connection.subscribed = true;
      if (connection.deadlineTimer !== null) clearTimeout(connection.deadlineTimer);
      connection.deadlineTimer = null;
      session.retryAttempt = 0;
      setStatus('connected');
      // Inclui a primeira assinatura para cobrir a janela entre a busca HTTP e o canal.
      if (isCurrentConnection(session, connection)) emit(session, { type: 'resync' });
      return;
    case 'chat.message.sent':
      if (connection.subscribed && message.channel === session.channel) {
        emit(session, { type: message.event, message: message.message });
      }
      return;
    case 'match.request.changed':
      if (connection.subscribed && message.channel === session.channel) {
        emit(session, { type: message.event, matchId: message.matchId, status: message.status });
      }
  }
}

function connect(session: RealtimeSession): void {
  if (!canConnect(session) || session.connection) return;
  setStatus('connecting');
  if (!canConnect(session)) return;
  let socket: WebSocket;
  try {
    socket = new WebSocket(session.url);
  } catch {
    reconnect(session);
    return;
  }
  const connection: Connection = {
    socket,
    controller: new AbortController(),
    established: false,
    subscribeSent: false,
    subscribed: false,
    activityTimeoutMs: MAX_ACTIVITY_TIMEOUT_MS,
    deadlineTimer: null,
    activityTimer: null,
    pongTimer: null,
  };
  session.connection = connection;
  connection.deadlineTimer = setTimeout(() => {
    if (isCurrentConnection(session, connection)) reconnect(session);
  }, CONNECTION_TIMEOUT_MS);
  socket.onmessage = (event) => {
    if (!isCurrentConnection(session, connection)) return;
    if (connection.established) resetActivity(session, connection);
    const message = parsePusherMessage(event.data);
    if (message) handleMessage(session, connection, message);
  };
  socket.onerror = () => {
    if (isCurrentConnection(session, connection)) reconnect(session);
  };
  socket.onclose = (event) => {
    if (isCurrentConnection(session, connection)) {
      reconnect(session, classifyPusherError(event.code ?? 1006));
    }
  };
}

/** A mesma pessoa só inicia outra sessão depois de stopRealtime(). */
export function startRealtime(userId: number): void {
  if (currentSession?.userId === userId) return;
  endSession();
  const url = buildPusherUrl({
    key: env.pusherKey,
    cluster: env.pusherCluster,
    host: env.pusherHost,
    port: env.pusherPort,
    tls: env.pusherTls,
  });
  if (!url || !Number.isSafeInteger(userId) || userId <= 0) {
    setStatus('disabled');
    return;
  }
  const session: RealtimeSession = {
    generation,
    userId,
    channel: `private-users.${userId}.chat`,
    url,
    paused: AppState.currentState === 'background' || AppState.currentState === 'inactive',
    halted: false,
    retryAttempt: 0,
    retryTimer: null,
    connection: null,
    appStateSubscription: null,
  };
  currentSession = session;
  session.appStateSubscription = AppState.addEventListener('change', (nextState) => {
    if (!isCurrent(session)) return;
    if (nextState !== 'active') {
      session.paused = true;
      clearRetry(session);
      disconnect(session);
      if (!session.halted) setStatus('offline');
    } else if (session.paused) {
      session.paused = false;
      // Também permite a busca HTTP quando o broadcast continua desativado.
      emit(session, { type: 'resync' });
      if (canConnect(session)) connect(session);
    }
  });
  if (session.paused) setStatus('offline');
  else connect(session);
}

function endSession(): void {
  generation += 1;
  const session = currentSession;
  currentSession = null;
  if (session) {
    session.appStateSubscription?.remove();
    clearRetry(session);
    disconnect(session);
  }
}

export function stopRealtime(): void {
  endSession();
  setStatus(env.pusherKey?.trim() ? 'offline' : 'disabled');
}

export function subscribeRealtime(listener: RealtimeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getRealtimeStatus(): RealtimeStatus {
  return status;
}

export function subscribeRealtimeStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}
