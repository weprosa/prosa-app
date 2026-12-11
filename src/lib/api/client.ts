import { env } from '@/lib/env';
import { clearSession, getSession, isExpired, saveSession, type Session } from '@/lib/session';

const TIMEOUT_MS = 15_000;
const REFRESH_WINDOW_MS = 5 * 60 * 1000;
const sessionExpiredListeners = new Set<() => void>();
let refreshPromise: Promise<boolean> | null = null;
let refreshSessionId: string | null = null;

/** Erro de resposta da API. `fieldErrors` segue o formato de validação (422) do Laravel. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Sem rede, timeout, ou `EXPO_PUBLIC_API_URL` ausente. */
export class NetworkError extends Error {
  constructor(options?: ErrorOptions) {
    super('Não foi possível conectar ao servidor.', options);
    this.name = 'NetworkError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  auth?: boolean;
};

export function onSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function sessionChanged(): ApiError {
  return new ApiError('Sua sessão mudou. Tente de novo.', 401);
}

async function getSameSession(sessionId: string): Promise<Session> {
  const session = await getSession();
  // Sem sessão alguma, quem limpou já avisou os ouvintes: só falta recusar esta chamada.
  if (!session) throw new ApiError('Sua sessão expirou. Entre de novo.', 401);
  if (session.sessionId !== sessionId) throw sessionChanged();
  return session;
}

async function expireSession(sessionId: string | null): Promise<never> {
  // Uma falha antiga não pode apagar nem deslogar uma nova entrada.
  if (!(await clearSession(sessionId))) throw sessionChanged();
  if (await getSession()) throw sessionChanged();
  for (const listener of sessionExpiredListeners) {
    try {
      listener();
    } catch {
      // Um ouvinte não deve impedir os demais de receber o aviso.
    }
  }
  throw new ApiError('Sua sessão expirou. Entre de novo.', 401);
}

async function performRefresh(session: Session): Promise<boolean> {
  try {
    if (!env.apiUrl) return false;

    const response = await fetch(`${env.apiUrl}/v1/auth/refresh`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return false;

    const payload: unknown = await response.json();
    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('token' in payload) ||
      typeof payload.token !== 'object' ||
      payload.token === null
    ) {
      return false;
    }
    const token = payload.token;
    if (
      !('access_token' in token) ||
      typeof token.access_token !== 'string' ||
      !token.access_token ||
      !('token_type' in token) ||
      token.token_type !== 'Bearer' ||
      !('expires_in' in token) ||
      typeof token.expires_in !== 'number' ||
      !Number.isFinite(token.expires_in) ||
      token.expires_in <= 0
    ) {
      return false;
    }

    // O refresh só pode atualizar a entrada que o iniciou.
    return await saveSession(token.access_token, token.expires_in, session.sessionId);
  } catch {
    return false;
  }
}

export async function refreshSession(sessionId?: string): Promise<boolean> {
  const session = await getSession().catch(() => null);
  if (
    !session ||
    (sessionId !== undefined && session.sessionId !== sessionId) ||
    isExpired(session)
  ) {
    return false;
  }
  // Uma entrada nova não compartilha o refresh ainda pendente da anterior.
  if (!refreshPromise || refreshSessionId !== session.sessionId) {
    const promise = performRefresh(session).finally(() => {
      if (refreshPromise === promise) {
        refreshPromise = null;
        refreshSessionId = null;
      }
    });
    refreshPromise = promise;
    refreshSessionId = session.sessionId;
  }
  return refreshPromise;
}

export async function api<T>(
  path: string,
  { method = 'GET', body, signal, auth = true }: RequestOptions = {},
) {
  if (!env.apiUrl) throw new NetworkError();

  let session = auth ? await getSession() : null;
  const sessionId = session?.sessionId ?? null;
  if (auth && !session) return expireSession(sessionId);
  if (session) {
    if (isExpired(session)) return expireSession(session.sessionId);
    if (session.expiresAt - Date.now() < REFRESH_WINDOW_MS) {
      const refreshed = await refreshSession(session.sessionId);
      session = await getSameSession(session.sessionId);
      if (!refreshed || isExpired(session)) return expireSession(session.sessionId);
    }
  }

  const request = async (token?: string): Promise<Response> => {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    const isFormData = body instanceof FormData;
    try {
      return await fetch(`${env.apiUrl}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body !== undefined && !isFormData && { 'Content-Type': 'application/json' }),
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
    } catch (cause) {
      throw new NetworkError({ cause });
    }
  };

  let response = await request(session?.token);
  if (response.status === 401 && session) {
    // Token novo só permite repetir quando pertence à mesma entrada.
    const latest = await getSameSession(session.sessionId);
    const alreadyRefreshed = latest.token !== session.token;
    const refreshed = alreadyRefreshed || (await refreshSession(session.sessionId));
    const refreshedSession = await getSameSession(session.sessionId);
    if (!refreshed || isExpired(refreshedSession)) {
      return expireSession(session.sessionId);
    }
    response = await request(refreshedSession.token);
    if (response.status === 401) {
      await getSameSession(session.sessionId);
      return expireSession(session.sessionId);
    }
  }

  const payload = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      payload?.message ?? 'Algo deu errado. Tente de novo.',
      response.status,
      payload?.errors,
    );
  }

  return payload as T;
}
