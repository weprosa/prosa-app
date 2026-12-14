export type ApiChatMessageLike = {
  id: number;
  conversation_id: number;
  sender_id: number;
  client_message_id: string;
  body: string;
  created_at: string;
};

export type RealtimeEvent =
  | { type: 'chat.message.sent'; message: ApiChatMessageLike }
  | { type: 'match.request.changed'; matchId: number; status: string }
  | { type: 'resync' };

export type RealtimeStatus = 'disabled' | 'connecting' | 'connected' | 'offline';

export type PusherConfig = {
  key?: string;
  cluster?: string;
  host?: string;
  port?: string;
  tls?: string;
};

export type ReconnectAction = 'stop' | 'retry' | 'retry-now';

export type PusherMessage =
  | { event: 'pusher:connection_established'; socketId: string; activityTimeout: number }
  | { event: 'pusher:ping' | 'pusher:pong' }
  | { event: 'pusher:error'; code: number }
  | { event: 'pusher_internal:subscription_succeeded'; channel: string }
  | { event: 'chat.message.sent'; channel: string; message: ApiChatMessageLike }
  | { event: 'match.request.changed'; channel: string; matchId: number; status: string };

/** Configuração ausente ou inválida desliga o transporte, sem tentar outra origem. */
export function buildPusherUrl(config: PusherConfig): string | null {
  const key = config.key?.trim();
  if (!key) return null;

  let host = config.host?.trim();
  let port = '443';
  let scheme = 'wss';
  if (host) {
    if (!/^(?:[a-z\d.-]+|\[[a-f\d:]+\])$/i.test(host)) return null;
    const tls = config.tls?.trim() || 'true';
    if (tls !== 'true' && tls !== 'false') return null;
    scheme = tls === 'false' ? 'ws' : 'wss';
    port = config.port?.trim() || (scheme === 'ws' ? '80' : '443');
    if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65_535) return null;
  } else {
    const cluster = config.cluster?.trim() || 'mt1';
    if (!/^[a-z\d-]+$/i.test(cluster)) return null;
    host = `ws-${cluster}.pusher.com`;
  }

  return `${scheme}://${host}:${port}/app/${encodeURIComponent(key)}?protocol=7&client=prosa-app&version=1.0&flash=false`;
}

export function classifyPusherError(code: number): ReconnectAction {
  if (Number.isInteger(code) && code >= 4000 && code <= 4099) return 'stop';
  if (Number.isInteger(code) && code >= 4200 && code <= 4299) return 'retry-now';
  return 'retry';
}

/** Espera em ms; a amostra injetável torna a variação aleatória testável. */
export function getReconnectDelay(attempt: number, random = Math.random()): number {
  const exponent = Number.isFinite(attempt) ? Math.min(5, Math.max(0, Math.floor(attempt))) : 0;
  const ceiling = Math.min(30_000, 1000 * 2 ** exponent);
  const sample = Number.isFinite(random) ? Math.min(1, Math.max(0, random)) : 0.5;
  return Math.max(1000, Math.round((ceiling * (1 + sample)) / 2));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJson(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

function isId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function parseChatMessage(value: unknown): ApiChatMessageLike | null {
  if (
    !isRecord(value) ||
    !isId(value.id) ||
    !isId(value.conversation_id) ||
    !isId(value.sender_id) ||
    typeof value.client_message_id !== 'string' ||
    !value.client_message_id ||
    typeof value.body !== 'string' ||
    typeof value.created_at !== 'string' ||
    !Number.isFinite(Date.parse(value.created_at))
  ) {
    return null;
  }
  return {
    id: value.id,
    conversation_id: value.conversation_id,
    sender_id: value.sender_id,
    client_message_id: value.client_message_id,
    body: value.body,
    created_at: value.created_at,
  };
}

/** Faz as duas decodificações do protocolo e só expõe os campos conhecidos. */
export function parsePusherMessage(raw: unknown): PusherMessage | null {
  if (typeof raw !== 'string') return null;
  const envelope = parseJson(raw);
  if (!isRecord(envelope)) return null;
  // Alguns servidores (como o Soketi) omitem `data` em eventos internos sem conteúdo.
  const data = envelope.data === undefined ? {} : parseJson(envelope.data);

  switch (envelope.event) {
    case 'pusher:connection_established':
      if (
        !isRecord(data) ||
        typeof data.socket_id !== 'string' ||
        data.socket_id.length > 80 ||
        !/^\d+\.\d+$/.test(data.socket_id) ||
        typeof data.activity_timeout !== 'number' ||
        !Number.isFinite(data.activity_timeout) ||
        data.activity_timeout <= 0
      ) {
        return null;
      }
      return {
        event: envelope.event,
        socketId: data.socket_id,
        activityTimeout: data.activity_timeout,
      };
    case 'pusher:ping':
    case 'pusher:pong':
      return isRecord(data) ? { event: envelope.event } : null;
    case 'pusher:error':
      return isRecord(data) && typeof data.code === 'number' && Number.isInteger(data.code)
        ? { event: envelope.event, code: data.code }
        : null;
    case 'pusher_internal:subscription_succeeded':
      return typeof envelope.channel === 'string' && isRecord(data)
        ? { event: envelope.event, channel: envelope.channel }
        : null;
    case 'chat.message.sent': {
      if (!isRecord(data) || typeof envelope.channel !== 'string') return null;
      const message = parseChatMessage(data.message);
      return message ? { event: envelope.event, channel: envelope.channel, message } : null;
    }
    case 'match.request.changed':
      return isRecord(data) &&
        typeof envelope.channel === 'string' &&
        isId(data.match_id) &&
        typeof data.status === 'string' &&
        data.status.length > 0
        ? {
            event: envelope.event,
            channel: envelope.channel,
            matchId: data.match_id,
            status: data.status,
          }
        : null;
    default:
      return null;
  }
}
