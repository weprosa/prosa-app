import { resetLocationSync } from '@/lib/location-sync';
import { resetMatchStore } from '@/lib/matches';
import { resetPhotoStore } from '@/lib/photos';
import { queryClient } from '@/lib/query-client';
import { stopRealtime } from '@/lib/realtime';
import { getSession, isExpired } from '@/lib/session';
import { resetSocialStore } from '@/lib/social';

let generation = 0;
let activeSessionId: string | null = null;
const listeners = new Set<() => void>();

export function getActiveSessionId(): string | null {
  return activeSessionId;
}

export function subscribeActiveSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Chame ao abrir o app e depois de salvar uma nova entrada, nunca após renovar o token. */
export async function activateStoredSession(): Promise<void> {
  const startedGeneration = generation;
  const session = await getSession();
  // Uma leitura iniciada antes de sair não pode reativar a conta anterior.
  if (generation !== startedGeneration || !session || isExpired(session)) return;
  if (activeSessionId === session.sessionId) return;
  activeSessionId = session.sessionId;
  listeners.forEach((listener) => listener());
}

/** Invalida callbacks antigos antes de parar o transporte e descartar os dados da conta. */
export function resetUserData(): void {
  generation += 1;
  activeSessionId = null;
  resetLocationSync();
  stopRealtime();
  resetSocialStore();
  resetMatchStore();
  resetPhotoStore();
  queryClient.clear();
  listeners.forEach((listener) => listener());
}
