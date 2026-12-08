import {
  useMutation,
  useQuery,
  useQueryClient,
  type MutationFunctionContext,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { queryClient } from '@/lib/query-client';

import {
  getSocialGeneration,
  resetSocialState,
  fetchMessages,
  fetchPersonProfile,
  listConversations,
  markConversationRead,
  sendMessage,
  startConversation,
} from './social-service';
import type { Conversation, Message, PersonProfile, StartConversationInput } from './types';

export const socialQueryKeys = {
  all: ['social'] as const,
  conversations: ['social', 'conversations'] as const,
  messages: (conversationId: string) => ['social', 'messages', conversationId] as const,
  personProfile: (personId: number) => ['social', 'person-profile', personId] as const,
};

/** Limpa dados sociais da sessão e impede que operações antigas recriem o cache. */
export function resetSocialStore(): void {
  resetSocialState();
  void queryClient.cancelQueries({ queryKey: socialQueryKeys.all });
  queryClient.removeQueries({ queryKey: socialQueryKeys.all });
}

// O contexto é único por execução, inclusive em envios serializados do mesmo chat.
const mutationGenerations = new WeakMap<MutationFunctionContext, number>();

function beginMutation(context: MutationFunctionContext): void {
  mutationGenerations.set(context, getSocialGeneration());
}

function isCurrentMutation(context: MutationFunctionContext): boolean {
  return mutationGenerations.get(context) === getSocialGeneration();
}

function assertCurrentMutation(context: MutationFunctionContext): void {
  if (!isCurrentMutation(context)) {
    throw new Error('Sua sessão mudou. Abra a conversa de novo para continuar.');
  }
}

export function useConversations(): UseQueryResult<Conversation[], Error> {
  return useQuery({ queryKey: socialQueryKeys.conversations, queryFn: listConversations });
}

export function useMessages(conversationId: string): UseQueryResult<Message[], Error> {
  return useQuery({
    queryKey: socialQueryKeys.messages(conversationId),
    queryFn: () => fetchMessages(conversationId),
    enabled: !!conversationId,
  });
}

export function usePersonProfile(personId: number): UseQueryResult<PersonProfile | null, Error> {
  return useQuery({
    queryKey: socialQueryKeys.personProfile(personId),
    queryFn: () => fetchPersonProfile(personId),
    enabled: Number.isInteger(personId),
  });
}

let optimisticSequence = 0;

export type SendMessageContext = {
  optimistic: Message;
  previousConversation: Conversation | undefined;
  previousConversationIndex: number;
};

export function useSendMessage(
  conversationId: string,
): UseMutationResult<Message, Error, string, SendMessageContext | undefined> {
  const queryClient = useQueryClient();
  const messageKey = socialQueryKeys.messages(conversationId);

  return useMutation({
    mutationKey: ['social', 'send-message', conversationId],
    // Serializa envios do mesmo chat; chats diferentes continuam independentes.
    scope: { id: `send-message:${conversationId}` },
    mutationFn: (text: string, mutationContext) => {
      assertCurrentMutation(mutationContext);
      return sendMessage(conversationId, text);
    },
    onMutate: async (text, mutationContext) => {
      beginMutation(mutationContext);
      if (!text.trim()) return undefined;
      await Promise.all([
        queryClient.cancelQueries({ queryKey: messageKey }),
        queryClient.cancelQueries({ queryKey: socialQueryKeys.conversations }),
      ]);
      assertCurrentMutation(mutationContext);
      const optimistic: Message = {
        id: `optimistic-${++optimisticSequence}`,
        conversationId,
        text: text.trim(),
        sentAt: new Date().toISOString(),
        fromMe: true,
        status: 'sent',
      };
      const previousConversations = queryClient.getQueryData<Conversation[]>(
        socialQueryKeys.conversations,
      );
      const previousConversation = previousConversations?.find(
        (item) => item.id === conversationId,
      );
      const previousConversationIndex =
        previousConversations?.findIndex((item) => item.id === conversationId) ?? -1;
      queryClient.setQueryData<Message[]>(messageKey, (current = []) => [...current, optimistic]);
      queryClient.setQueryData<Conversation[]>(socialQueryKeys.conversations, (current) => {
        const conversation = current?.find((item) => item.id === conversationId);
        if (!current || !conversation) return current;
        return [
          {
            ...conversation,
            lastMessage: { text: optimistic.text, sentAt: optimistic.sentAt, fromMe: true },
            unreadCount: 0,
          },
          ...current.filter((item) => item.id !== conversationId),
        ];
      });
      return { optimistic, previousConversation, previousConversationIndex };
    },
    onError: (_error, _text, context, mutationContext) => {
      if (!context || !isCurrentMutation(mutationContext)) return;
      // Remove só o envio que falhou: não descarta outros envios otimistas.
      queryClient.setQueryData<Message[]>(messageKey, (current) =>
        current?.filter((message) => message.id !== context.optimistic.id),
      );
      queryClient.setQueryData<Conversation[]>(socialQueryKeys.conversations, (current) => {
        const conversation = current?.find((item) => item.id === conversationId);
        if (
          !current ||
          !conversation ||
          !context.previousConversation ||
          conversation.lastMessage.sentAt !== context.optimistic.sentAt ||
          conversation.lastMessage.text !== context.optimistic.text
        )
          return current;
        const restored = current.filter((item) => item.id !== conversationId);
        restored.splice(context.previousConversationIndex, 0, context.previousConversation);
        return restored;
      });
    },
    onSuccess: (message, _text, context, mutationContext) => {
      if (!isCurrentMutation(mutationContext)) return;
      queryClient.setQueryData<Message[]>(messageKey, (current = []) => {
        if (current.some((item) => item.id === context?.optimistic.id)) {
          return current.map((item) => (item.id === context?.optimistic.id ? message : item));
        }
        return current.some((item) => item.id === message.id) ? current : [...current, message];
      });
    },
    onSettled: async (_data, _error, _text, _context, mutationContext) => {
      if (!isCurrentMutation(mutationContext)) return;
      // As mensagens já foram reconciliadas; atualiza só a lista ao terminar a fila.
      if (queryClient.isMutating({ mutationKey: ['social', 'send-message'] }) === 1) {
        await queryClient.invalidateQueries({ queryKey: socialQueryKeys.conversations });
      }
    },
  });
}

export function useStartConversation(): UseMutationResult<string, Error, StartConversationInput> {
  const queryClient = useQueryClient();
  return useMutation({
    onMutate: (_input, mutationContext) => beginMutation(mutationContext),
    mutationFn: (input, mutationContext) => {
      assertCurrentMutation(mutationContext);
      return startConversation(input);
    },
    onSuccess: (_id, _input, _context, mutationContext) => {
      if (!isCurrentMutation(mutationContext)) return;
      return queryClient.invalidateQueries({ queryKey: socialQueryKeys.conversations });
    },
  });
}

// PROPOSTA: acompanha o serviço em memória até existir contrato de leitura na API.
export function useMarkConversationRead(): UseMutationResult<
  void,
  Error,
  string,
  number | undefined
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (conversationId, mutationContext) => {
      assertCurrentMutation(mutationContext);
      return markConversationRead(conversationId);
    },
    onMutate: async (conversationId, mutationContext) => {
      beginMutation(mutationContext);
      await queryClient.cancelQueries({ queryKey: socialQueryKeys.conversations });
      assertCurrentMutation(mutationContext);
      const previous = queryClient
        .getQueryData<Conversation[]>(socialQueryKeys.conversations)
        ?.find((item) => item.id === conversationId)?.unreadCount;
      queryClient.setQueryData<Conversation[]>(socialQueryKeys.conversations, (current) =>
        current?.map((item) => (item.id === conversationId ? { ...item, unreadCount: 0 } : item)),
      );
      return previous;
    },
    onError: (_error, conversationId, previous, mutationContext) => {
      if (previous === undefined || !isCurrentMutation(mutationContext)) return;
      queryClient.setQueryData<Conversation[]>(socialQueryKeys.conversations, (current) =>
        current?.map((item) =>
          item.id === conversationId && item.unreadCount === 0
            ? { ...item, unreadCount: previous }
            : item,
        ),
      );
    },
  });
}
