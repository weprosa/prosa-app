import { api } from '@/lib/api/client';
import { currentUserQueryOptions } from '@/lib/current-user';
import { queryClient } from '@/lib/query-client';
import { withLatestMessageId } from '@/lib/social/conversation-order';
import { assertSocialGeneration, getSocialGeneration } from '@/lib/social/session';
import type {
  ApiChatMessage,
  Conversation,
  Message,
  MessagesPage,
  Person,
  SendMessageInput,
} from '@/lib/social/types';

type ApiConversation = {
  id: number;
  profile: { id: number; nickname: string | null };
  latest_message: ApiChatMessage | null;
};
type SimplePage<T> = { data: T[]; links: { next: string | null } };
type CursorPage<T> = { data: T[]; meta: { next_cursor: string | null } };

const CONVERSATIONS_PATH = '/v1/me/conversations';
const MAX_CONVERSATION_PAGES = 10;

export function toMessage(api: ApiChatMessage, myId: number): Message {
  const clientMessageId = api.client_message_id.toLowerCase();
  return {
    key: clientMessageId,
    id: api.id,
    clientMessageId,
    conversationId: api.conversation_id,
    text: api.body,
    sentAt: api.created_at,
    fromMe: api.sender_id === myId,
    status: 'sent',
  };
}

export function validateMessageText(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Escreva uma mensagem antes de enviar.');
  // O Laravel conta caracteres Unicode, sem contar duas vezes os pares substitutos.
  if ([...trimmed].length > 2000) {
    throw new Error('Sua mensagem pode ter até 2000 caracteres. Encurte o texto e tente de novo.');
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(trimmed)) {
    throw new Error('Sua mensagem contém um caractere inválido. Revise o texto e tente de novo.');
  }
  return trimmed;
}

export async function listConversations(signal?: AbortSignal): Promise<Conversation[]> {
  const generation = getSocialGeneration();
  const myId = await queryClient.fetchQuery(currentUserQueryOptions);
  assertSocialGeneration(generation);
  const conversations = new Map<number, Conversation>();
  for (let page = 1; page <= MAX_CONVERSATION_PAGES; page++) {
    const response = await api<SimplePage<ApiConversation>>(`${CONVERSATIONS_PATH}?page=${page}`, {
      signal,
    });
    assertSocialGeneration(generation);
    for (const item of response.data) {
      const person: Person = { id: item.profile.id, nickname: item.profile.nickname ?? '' };
      const latest = item.latest_message && toMessage(item.latest_message, myId);
      // Uma conversa que mudou de página durante a busca não sobrescreve a versão mais nova.
      if (!conversations.has(item.id)) {
        conversations.set(
          item.id,
          withLatestMessageId(
            {
              id: item.id,
              person,
              lastMessage: latest && {
                text: latest.text,
                sentAt: latest.sentAt,
                fromMe: latest.fromMe,
              },
            },
            item.latest_message?.id,
          ),
        );
      }
    }
    if (!response.links.next) return [...conversations.values()];
  }
  // O limite evita buscas sem fim sem descartar as conversas que já chegaram.
  return [...conversations.values()];
}

export async function fetchMessagesPage(
  conversationId: number,
  cursor?: string,
  signal?: AbortSignal,
): Promise<MessagesPage> {
  const generation = getSocialGeneration();
  const myId = await queryClient.fetchQuery(currentUserQueryOptions);
  assertSocialGeneration(generation);
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  const response = await api<CursorPage<ApiChatMessage>>(
    `${CONVERSATIONS_PATH}/${conversationId}/messages${query}`,
    { signal },
  );
  assertSocialGeneration(generation);
  return {
    messages: response.data.map((message) => toMessage(message, myId)).reverse(),
    nextCursor: response.meta.next_cursor,
    httpSyncCursor: response.data.reduce((latest, message) => Math.max(latest, message.id), 0),
  };
}

export async function fetchMessagesAfter(
  conversationId: number,
  afterId: number,
  signal?: AbortSignal,
): Promise<Message[]> {
  const generation = getSocialGeneration();
  const myId = await queryClient.fetchQuery(currentUserQueryOptions);
  assertSocialGeneration(generation);
  const messages = new Map<number, Message>();
  const seenCursors = new Set<string>();
  let cursor: string | null = null;
  do {
    const query: string = `?after_id=${afterId}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
    const response: CursorPage<ApiChatMessage> = await api<CursorPage<ApiChatMessage>>(
      `${CONVERSATIONS_PATH}/${conversationId}/messages${query}`,
      { signal },
    );
    assertSocialGeneration(generation);
    for (const message of response.data) messages.set(message.id, toMessage(message, myId));
    cursor = response.meta.next_cursor;
    if (cursor && seenCursors.has(cursor)) {
      throw new Error('Não foi possível carregar as novidades. Abra a conversa de novo.');
    }
    if (cursor) seenCursors.add(cursor);
  } while (cursor);
  return [...messages.values()].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
}

export async function sendMessage({
  recipientId,
  text,
  clientMessageId,
}: SendMessageInput): Promise<Message> {
  const body = validateMessageText(text);
  const generation = getSocialGeneration();
  const myId = await queryClient.fetchQuery(currentUserQueryOptions);
  assertSocialGeneration(generation);
  const response = await api<{ data: ApiChatMessage }>(`${CONVERSATIONS_PATH}/messages`, {
    method: 'POST',
    body: {
      recipient_id: recipientId,
      client_message_id: clientMessageId.toLowerCase(),
      body,
    },
  });
  assertSocialGeneration(generation);
  return toMessage(response.data, myId);
}
