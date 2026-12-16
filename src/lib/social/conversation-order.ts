import type { Conversation } from '@/lib/social/types';

// Metadado interno: a ordem da API usa o ID da mensagem, sem ampliar o tipo público.
const latestMessageIds = new WeakMap<Conversation, number>();

export function latestMessageId(conversation: Conversation): number | undefined {
  return latestMessageIds.get(conversation);
}

export function withLatestMessageId(
  conversation: Conversation,
  id: number | undefined,
): Conversation {
  if (id !== undefined) latestMessageIds.set(conversation, id);
  return conversation;
}
