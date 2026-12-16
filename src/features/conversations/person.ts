import { router } from 'expo-router';

import type { Person } from '@/lib/social';

/** O apelido pode vir vazio da API; a linha ainda precisa de um nome legível. */
export function displayName(...nicknames: (string | undefined)[]): string {
  return nicknames.find((nickname) => nickname?.trim())?.trim() ?? 'Sua conexão';
}

/** O chat é da pessoa: funciona antes e depois de existir uma conversa na API. */
export function openChat(person: Person): void {
  router.push({
    pathname: '/chat/[personId]',
    params: { personId: String(person.id), nickname: person.nickname },
  });
}
