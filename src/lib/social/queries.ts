import {
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
  type UseMutationResult,
} from '@tanstack/react-query';

import { ApiError } from '@/lib/api/client';
import { currentUserQueryKey } from '@/lib/current-user';
import { queryClient } from '@/lib/query-client';

import { createClientMessageId } from './client-message-id';
import {
  cacheMessages,
  cacheOutgoing,
  confirmChat,
  findCachedMessage,
  flattenMessages,
  httpSyncCursor,
  mergeConversations,
  mergeMessages,
  mergeMessagesData,
  readChat,
  updateConversationPreview,
  type ChatState,
  type MessagesData,
} from '@/lib/social/cache';
import { socialQueryKeys } from '@/lib/social/query-keys';
import {
  assertSocialGeneration,
  getSocialGeneration,
  resetSocialGeneration,
} from '@/lib/social/session';
import {
  fetchMessagesAfter,
  fetchMessagesPage,
  listConversations,
  sendMessage,
  toMessage,
  validateMessageText,
} from '@/lib/social/social-service';
import type { ApiChatMessage, Conversation, Message, MessagesPage } from '@/lib/social/types';

export { socialQueryKeys } from '@/lib/social/query-keys';

/** Limpa dados e impede que respostas e envios enfileirados atravessem sessões. */
export function resetSocialStore(): void {
  resetSocialGeneration();
  for (const queryKey of [socialQueryKeys.all, currentUserQueryKey]) {
    void queryClient.cancelQueries({ queryKey });
    queryClient.removeQueries({ queryKey });
  }
}

export function invalidateConversations(): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: socialQueryKeys.conversations });
}

export function useConversations(): UseQueryResult<Conversation[], Error> {
  return useQuery({
    queryKey: socialQueryKeys.conversations,
    queryFn: ({ signal }) => listConversations(signal),
    structuralSharing: (previous, incoming) =>
      mergeConversations(previous as Conversation[] | undefined, incoming as Conversation[]),
  });
}

export function useChat(personId: number) {
  const conversations = useConversations();
  // O chat também existe antes da primeira mensagem, quando ainda não há conversa na API.
  const cached = useQuery<ChatState>({
    queryKey: socialQueryKeys.chat(personId),
    queryFn: skipToken,
  });
  // Tudo vem das assinaturas (lista e cache do chat): uma leitura direta do QueryClient
  // seria memorizada pelo React Compiler e não veria a conversa criada pelo primeiro envio.
  const conversation = conversations.data?.find((item) => item.person.id === personId);
  const conversationId = conversation?.id ?? cached.data?.conversationId ?? null;
  return {
    conversationId,
    person: conversation?.person ?? cached.data?.person ?? null,
    isLoading: conversations.isLoading,
    error: conversations.error,
    // Descobrir a conversa por HTTP não descarta os envios locais que falharam.
    pendingMessages: cached.data?.pendingMessages ?? [],
  };
}

export function useMessages(conversationId: number | null, pendingMessages: Message[] = []) {
  const client = useQueryClient();
  const generation = getSocialGeneration();
  const query = useInfiniteQuery<
    MessagesPage,
    Error,
    MessagesData,
    ReturnType<typeof socialQueryKeys.messages>,
    string | undefined
  >({
    queryKey: socialQueryKeys.messages(conversationId),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => {
      assertSocialGeneration(generation);
      if (conversationId === null) throw new Error('A conversa ainda não recebeu mensagens.');
      return fetchMessagesPage(conversationId, pageParam, signal);
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: conversationId !== null,
    // Um cache criado pelo envio ou pelo tempo real ainda precisa buscar o histórico.
    staleTime: 0,
    structuralSharing: (previous, incoming) =>
      mergeMessagesData(previous as MessagesData | undefined, incoming as MessagesData),
  });

  async function fetchNewer(): Promise<void> {
    assertSocialGeneration(generation);
    if (conversationId === null) return;
    const afterId = httpSyncCursor(
      client.getQueryData<MessagesData>(socialQueryKeys.messages(conversationId)),
    );
    // O contrato aceita after_id >= 1; sem busca HTTP anterior, carrega a página recente.
    if (afterId === 0) {
      const result = await query.refetch();
      if (result.error) throw result.error;
      assertSocialGeneration(generation);
      return;
    }
    const incoming = await fetchMessagesAfter(conversationId, afterId);
    assertSocialGeneration(generation);
    // fetchMessagesAfter só termina após consumir todas as páginas. Uma falha não
    // avança o cursor, e IDs confirmados por envio/tempo real nunca entram nele.
    const fetchedCursor = incoming.reduce(
      (latest, message) => Math.max(latest, message.id ?? 0),
      afterId,
    );
    cacheMessages(client, conversationId, incoming, fetchedCursor);
    for (const message of incoming) {
      if (!updateConversationPreview(client, message)) {
        void client.invalidateQueries({ queryKey: socialQueryKeys.conversations });
      }
    }
  }

  return {
    ...query,
    messages: mergeMessages(flattenMessages(query.data), pendingMessages),
    fetchNewer,
  };
}

type Submission = { message: Message; generation: number };
export type SendMessageContext = { optimistic: Message; generation: number };

export type SendMessageResult = Omit<
  UseMutationResult<Message, Error, Submission, SendMessageContext>,
  'mutate' | 'mutateAsync' | 'variables'
> & {
  variables: Message | undefined;
  mutate: (text: string) => void;
  mutateAsync: (text: string) => Promise<Message>;
  retry: (message: Message) => void;
  optimisticMessages: Message[];
};

export function useSendMessage(personId: number): SendMessageResult {
  const client = useQueryClient();
  const chat = useChat(personId);
  const generation = getSocialGeneration();
  const mutation = useMutation<Message, Error, Submission, SendMessageContext>({
    mutationKey: ['social', 'send-message', personId],
    scope: { id: `send-message:${personId}` },
    // Sem rede, a mensagem fica disponível para uma nova tentativa manual.
    networkMode: 'always',
    retry: false,
    onMutate: ({ message, generation }) => {
      assertSocialGeneration(generation);
      // Não espera pela rede nem pela posição na fila para mostrar a mensagem.
      cacheOutgoing(client, personId, message);
      return { optimistic: message, generation };
    },
    mutationFn: async ({ message, generation }) => {
      assertSocialGeneration(generation);
      const confirmed = findCachedMessage(client, personId, message.clientMessageId);
      if (confirmed?.status === 'sent') return confirmed;
      return sendMessage({
        recipientId: personId,
        text: message.text,
        clientMessageId: message.clientMessageId,
      });
    },
    onSuccess: (message, { generation }) => {
      if (generation !== getSocialGeneration()) return;
      const person = readChat(client, personId).person ?? { id: personId, nickname: '' };
      confirmChat(client, personId, message);
      updateConversationPreview(client, message, person);
      // A resposta de envio não traz nickname; a lista preenche o nome real.
      void client.invalidateQueries({ queryKey: socialQueryKeys.conversations });
    },
    onError: (error, { message, generation }) => {
      if (generation !== getSocialGeneration()) return;
      // Não apaga a mensagem e não rebaixa uma confirmação recebida pelo WebSocket.
      const current = findCachedMessage(client, personId, message.clientMessageId);
      if (current?.status === 'sent') return;
      const failureReason =
        error instanceof ApiError && error.status === 404
          ? 'unavailable'
          : error instanceof ApiError && error.status === 429
            ? 'rate-limit'
            : 'network';
      cacheOutgoing(client, personId, { ...message, status: 'failed', failureReason });
    },
  });

  function submission(input: string | Message): Submission {
    assertSocialGeneration(generation);
    if (typeof input !== 'string' && (!input.fromMe || input.status !== 'failed')) {
      throw new Error('Só é possível tentar de novo uma mensagem sua que não foi enviada.');
    }
    if (typeof input !== 'string' && input.failureReason === 'unavailable') {
      throw new Error('Não enviada. Essa conversa não está mais disponível.');
    }
    const clientMessageId =
      typeof input === 'string' ? createClientMessageId() : input.clientMessageId.toLowerCase();
    const message: Message = {
      key: clientMessageId,
      id: null,
      clientMessageId,
      conversationId: readChat(client, personId).conversationId,
      text: validateMessageText(typeof input === 'string' ? input : input.text),
      sentAt: typeof input === 'string' ? new Date().toISOString() : input.sentAt,
      fromMe: true,
      status: 'sending',
    };
    return { message, generation };
  }

  return {
    ...mutation,
    variables: mutation.variables?.message,
    mutate: (text: string) => mutation.mutate(submission(text)),
    mutateAsync: (text: string) => mutation.mutateAsync(submission(text)),
    retry: (message: Message) => mutation.mutate(submission(message)),
    optimisticMessages: chat.pendingMessages,
  };
}

/** Exige o usuário atual no cache; o chamador também deve descartar eventos do canal antigo. */
export function applyIncomingMessage(api: ApiChatMessage, myId: number): void {
  const message = toMessage(api, myId);
  const knownUserId = queryClient.getQueryData<number>(currentUserQueryKey);
  if (knownUserId !== myId) return;
  const conversation = queryClient
    .getQueryData<Conversation[]>(socialQueryKeys.conversations)
    ?.find((item) => item.id === api.conversation_id);
  const chats = queryClient.getQueriesData<ChatState>({ queryKey: ['social', 'chat'] });
  const pendingChat = chats.find(([, chat]) =>
    chat?.pendingMessages.some(
      (item) => item.clientMessageId.toLowerCase() === message.clientMessageId,
    ),
  );
  const personId =
    conversation?.person.id ??
    (pendingChat ? pendingChat[0][2] : message.fromMe ? undefined : api.sender_id);
  if (typeof personId === 'number') confirmChat(queryClient, personId, message);
  else cacheMessages(queryClient, api.conversation_id, [message]);
  if (!updateConversationPreview(queryClient, message)) void invalidateConversations();
}
