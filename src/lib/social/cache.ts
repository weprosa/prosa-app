import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import { latestMessageId, withLatestMessageId } from '@/lib/social/conversation-order';
import { socialQueryKeys } from '@/lib/social/query-keys';
import type { Conversation, Message, MessagesPage, Person } from '@/lib/social/types';

export type MessagesData = InfiniteData<MessagesPage, string | undefined>;
export type ChatState = {
  conversationId: number | null;
  person: Person | null;
  pendingMessages: Message[];
};

function sameMessage(a: Message, b: Message): boolean {
  return (
    a.clientMessageId.toLowerCase() === b.clientMessageId.toLowerCase() ||
    (a.id !== null && a.id === b.id)
  );
}

/** HTTP, tempo real e novas tentativas compartilham a mesma identidade. */
export function mergeMessages(current: Message[], incoming: Message[]): Message[] {
  const result = [...current];
  for (const message of incoming) {
    const matches = result.filter((item) => sameMessage(item, message));
    // Uma falha HTTP posterior ao evento de confirmação não desfaz o envio.
    const confirmed = matches.find((item) => item.status === 'sent');
    const next = message.status === 'sent' ? message : (confirmed ?? message);
    for (let index = result.length - 1; index >= 0; index--) {
      if (sameMessage(result[index], message)) result.splice(index, 1);
    }
    result.push(next);
  }
  return result.sort((a, b) => {
    if (a.id !== null && b.id !== null) return a.id - b.id;
    if (a.id !== null) return -1;
    if (b.id !== null) return 1;
    return Date.parse(a.sentAt) - Date.parse(b.sentAt);
  });
}

export function flattenMessages(data: MessagesData | undefined): Message[] {
  return mergeMessages([], data?.pages.flatMap((page) => page.messages) ?? []);
}

export function httpSyncCursor(data: MessagesData | undefined): number {
  return data?.pages.reduce((latest, page) => Math.max(latest, page.httpSyncCursor ?? 0), 0) ?? 0;
}

/** Preserva mensagens que chegaram enquanto uma página estava em trânsito. */
export function mergeMessagesData(
  current: MessagesData | undefined,
  incoming: MessagesData,
): MessagesData {
  const all = mergeMessages(flattenMessages(current), flattenMessages(incoming));
  const remaining = new Set(all);
  const pages = incoming.pages.map((page) => ({
    ...page,
    messages: all.filter((message) => {
      if (!remaining.has(message) || !page.messages.some((item) => sameMessage(item, message))) {
        return false;
      }
      remaining.delete(message);
      return true;
    }),
  }));
  const syncedId = Math.max(httpSyncCursor(current), httpSyncCursor(incoming));
  if (pages.length === 0)
    return {
      pages: [{ messages: all, nextCursor: null, httpSyncCursor: syncedId }],
      pageParams: [undefined],
    };
  pages[0] = {
    ...pages[0],
    messages: mergeMessages(pages[0].messages, [...remaining]),
    httpSyncCursor: syncedId,
  };
  return { ...incoming, pages };
}

export function cacheMessages(
  client: QueryClient,
  conversationId: number,
  messages: Message[],
  fetchedHttpCursor?: number,
): void {
  client.setQueryData<MessagesData>(socialQueryKeys.messages(conversationId), (current) => {
    const initial: MessagesData = {
      pages: [{ messages: [], nextCursor: null }],
      pageParams: [undefined],
    };
    const data = current ?? initial;
    return mergeMessagesData(data, {
      ...data,
      pages: data.pages.map((page, index) =>
        index === 0
          ? {
              ...page,
              messages: mergeMessages(page.messages, messages),
              httpSyncCursor: Math.max(page.httpSyncCursor ?? 0, fetchedHttpCursor ?? 0),
            }
          : page,
      ),
    });
  });
}

export function readChat(client: QueryClient, personId: number): ChatState {
  const cached = client.getQueryData<ChatState>(socialQueryKeys.chat(personId));
  const conversation = client
    .getQueryData<Conversation[]>(socialQueryKeys.conversations)
    ?.find((item) => item.person.id === personId);
  return {
    conversationId: conversation?.id ?? cached?.conversationId ?? null,
    person: conversation?.person ?? cached?.person ?? null,
    pendingMessages: cached?.pendingMessages ?? [],
  };
}

export function cacheOutgoing(client: QueryClient, personId: number, message: Message): void {
  const chat = readChat(client, personId);
  const conversationId = message.conversationId ?? chat.conversationId;
  client.setQueryData<ChatState>(socialQueryKeys.chat(personId), {
    ...chat,
    pendingMessages: mergeMessages(chat.pendingMessages, [message]),
  });
  if (conversationId !== null)
    cacheMessages(client, conversationId, [{ ...message, conversationId }]);
}

export function findCachedMessage(
  client: QueryClient,
  personId: number,
  clientMessageId: string,
): Message | undefined {
  const chat = readChat(client, personId);
  const messages =
    chat.conversationId === null
      ? []
      : flattenMessages(
          client.getQueryData<MessagesData>(socialQueryKeys.messages(chat.conversationId)),
        );
  return [...messages, ...chat.pendingMessages].find(
    (item) => item.clientMessageId.toLowerCase() === clientMessageId.toLowerCase(),
  );
}

export function mergeConversations(
  current: Conversation[] | undefined,
  incoming: Conversation[],
): Conversation[] {
  const conversations = new Map(incoming.map((item) => [item.id, item]));
  for (const item of current ?? []) {
    const fresh = conversations.get(item.id);
    if (!fresh) conversations.set(item.id, item);
    else if (
      (latestMessageId(item) ?? 0) > (latestMessageId(fresh) ?? 0) ||
      (latestMessageId(item) === undefined &&
        Date.parse(item.lastMessage?.sentAt ?? '') > Date.parse(fresh.lastMessage?.sentAt ?? '')) ||
      (item.lastMessage && !fresh.lastMessage)
    ) {
      conversations.set(
        item.id,
        withLatestMessageId({ ...fresh, lastMessage: item.lastMessage }, latestMessageId(item)),
      );
    }
  }
  return [...conversations.values()].sort((a, b) => {
    const aId = latestMessageId(a);
    const bId = latestMessageId(b);
    if (aId !== undefined && bId !== undefined) return bId - aId;
    return (
      Date.parse(b.lastMessage?.sentAt ?? '1970-01-01') -
      Date.parse(a.lastMessage?.sentAt ?? '1970-01-01')
    );
  });
}

/** Associa inclusive os outros envios da fila ao ID recebido na primeira confirmação. */
export function confirmChat(client: QueryClient, personId: number, message: Message): void {
  if (message.conversationId === null) return;
  const chat = readChat(client, personId);
  const pending = chat.pendingMessages
    .filter((item) => !sameMessage(item, message))
    .map((item) => ({ ...item, conversationId: message.conversationId }));
  client.setQueryData<ChatState>(socialQueryKeys.chat(personId), {
    ...chat,
    conversationId: message.conversationId,
    pendingMessages: pending,
  });
  cacheMessages(client, message.conversationId, [...pending, message]);
}

export function updateConversationPreview(
  client: QueryClient,
  message: Message,
  person?: Person,
): boolean {
  if (message.conversationId === null) return false;
  const current = client.getQueryData<Conversation[]>(socialQueryKeys.conversations);
  const conversation = current?.find((item) => item.id === message.conversationId);
  const participant = conversation?.person ?? person;
  if (!participant) return false;
  const latestKnownId = flattenMessages(
    client.getQueryData<MessagesData>(socialQueryKeys.messages(message.conversationId)),
  ).reduce(
    (latest, item) => Math.max(latest, item.id ?? 0),
    conversation ? (latestMessageId(conversation) ?? 0) : 0,
  );
  if (message.id !== null && message.id < latestKnownId) return true;
  if (
    conversation?.lastMessage &&
    Date.parse(conversation.lastMessage.sentAt) > Date.parse(message.sentAt)
  )
    return true;
  const updated: Conversation = withLatestMessageId(
    {
      id: message.conversationId,
      person: participant,
      lastMessage: { text: message.text, sentAt: message.sentAt, fromMe: message.fromMe },
    },
    message.id ?? undefined,
  );
  const saved = client.setQueryData<Conversation[]>(
    socialQueryKeys.conversations,
    mergeConversations(current, [
      updated,
      ...(current ?? []).filter((item) => item.id !== updated.id),
    ]),
  );
  // O compartilhamento estrutural padrão pode copiar o objeto; preserva seu metadado.
  const stored = saved?.find((item) => item.id === message.conversationId);
  if (stored) withLatestMessageId(stored, message.id ?? undefined);
  return true;
}
