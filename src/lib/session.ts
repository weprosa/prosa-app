import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const SESSION_KEY = 'prosa.session-token';

export type Session = { token: string; expiresAt: number; sessionId: string };

// SecureStore (Keychain / Keystore) não existe na web. O preview web guarda o token
// só em memória; web não é plataforma de entrega.
let memorySession: string | null = null;
const isWeb = Platform.OS === 'web';
let sessionSequence = 0;
let sessionOperation: Promise<unknown> = Promise.resolve();

// A conferência e a escrita precisam ser indivisíveis, inclusive no SecureStore.
function serializeSession<T>(operation: () => Promise<T>): Promise<T> {
  const result = sessionOperation.then(operation);
  sessionOperation = result.catch(() => undefined);
  return result;
}

function createSessionId(): string {
  return `${Date.now().toString(36)}-${++sessionSequence}-${Math.random().toString(36).slice(2)}`;
}

async function writeSession(session: Session): Promise<void> {
  const stored = JSON.stringify(session);
  if (isWeb) memorySession = stored;
  else await SecureStore.setItemAsync(SESSION_KEY, stored);
}

async function readSession(): Promise<Session | null> {
  const stored = isWeb ? memorySession : await SecureStore.getItemAsync(SESSION_KEY);
  if (!stored) return null;

  let session: unknown;
  try {
    session = JSON.parse(stored);
  } catch {
    // Dados antigos ou corrompidos não representam uma sessão válida.
    return null;
  }
  if (
    typeof session !== 'object' ||
    session === null ||
    !('token' in session) ||
    typeof session.token !== 'string' ||
    !session.token ||
    !('expiresAt' in session) ||
    typeof session.expiresAt !== 'number' ||
    !Number.isFinite(session.expiresAt)
  ) {
    return null;
  }

  const sessionId =
    'sessionId' in session && typeof session.sessionId === 'string' && session.sessionId
      ? session.sessionId
      : null;
  const current = {
    token: session.token,
    expiresAt: session.expiresAt,
    sessionId: sessionId ?? createSessionId(),
  };
  // Migra sessões antigas sem trocar o token nem prolongar sua validade.
  if (!sessionId) await writeSession(current);
  return current;
}

export function getSession(): Promise<Session | null> {
  return serializeSession(readSession);
}

// Sem sessionId é uma nova entrada; com ele, só renova a sessão indicada.
export function saveSession(
  token: string,
  expiresInSeconds: number,
  sessionId?: string,
): Promise<boolean> {
  return serializeSession(async () => {
    if (sessionId !== undefined && (await readSession())?.sessionId !== sessionId) return false;
    await writeSession({
      token,
      expiresAt: Date.now() + expiresInSeconds * 1000,
      sessionId: sessionId ?? createSessionId(),
    });
    return true;
  });
}

// A expiração informa a origem; sair explicitamente continua limpando sem condição.
export function clearSession(sessionId?: string | null): Promise<boolean> {
  return serializeSession(async () => {
    if (sessionId !== undefined && ((await readSession())?.sessionId ?? null) !== sessionId) {
      return false;
    }
    if (isWeb) memorySession = null;
    else await SecureStore.deleteItemAsync(SESSION_KEY);
    return true;
  });
}

export function isExpired(session: Session, now = Date.now()): boolean {
  return now >= session.expiresAt;
}
