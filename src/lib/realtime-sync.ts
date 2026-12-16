import { useEffect } from 'react';

import { showToast } from '@/design-system';
import { useCurrentUserId } from '@/lib/current-user';
import { listMatches, matchQueryKeys, type MatchRequest } from '@/lib/matches';
import { queryClient } from '@/lib/query-client';
import {
  startRealtime,
  stopRealtime,
  subscribeRealtime,
  type ApiChatMessageLike,
  type RealtimeEvent,
} from '@/lib/realtime';
import { getActiveSessionId } from '@/lib/session-reset';
import { applyIncomingMessage, invalidateConversations, type ApiChatMessage } from '@/lib/social';

/**
 * O transporte já validou cada campo. Copiar campo a campo faz o TypeScript acusar
 * qualquer divergência futura entre os tipos das duas bibliotecas.
 */
function toApiMessage(message: ApiChatMessageLike): ApiChatMessage {
  return {
    id: message.id,
    conversation_id: message.conversation_id,
    sender_id: message.sender_id,
    client_message_id: message.client_message_id,
    body: message.body,
    created_at: message.created_at,
  };
}

async function refreshMatchesAndConversations(): Promise<void> {
  // O prefixo inclui pedidos, matches e sugestões.
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: matchQueryKeys.all }),
    invalidateConversations(),
  ]);
}

/**
 * Liga o tempo real aos caches enquanto houver uma pessoa com sessão. Monte uma única vez,
 * na raiz dentro do QueryClientProvider, somente após confirmar a sessão no armazenamento.
 */
export function useRealtimeSync(sessionId: string): void {
  const { data: myId } = useCurrentUserId();

  useEffect(() => {
    if (myId === undefined || getActiveSessionId() !== sessionId) return;
    const userId = myId;
    let active = true;
    const notified = new Set<number>();
    const resolving = new Set<number>();
    const isCurrent = () => active && getActiveSessionId() === sessionId;

    async function notifyAcceptedMatch(matchId: number): Promise<void> {
      if (notified.has(matchId) || resolving.has(matchId)) return;
      resolving.add(matchId);
      try {
        await refreshMatchesAndConversations();
        if (!isCurrent()) return;
        const cached = queryClient
          .getQueryData<MatchRequest[]>(matchQueryKeys.accepted)
          ?.find((match) => match.id === matchId);
        const match =
          cached ??
          (
            await queryClient.fetchQuery({
              queryKey: matchQueryKeys.accepted,
              queryFn: listMatches,
              staleTime: 0,
            })
          ).find((item) => item.id === matchId);
        if (!isCurrent() || !match || match.status !== 'accepted') return;
        notified.add(matchId);
        // Quem recebeu e aceitou já vê a tela “Deu prosa!”.
        if (match.direction !== 'sent') return;
        showToast({
          tone: 'success',
          title: `Deu prosa com ${match.person.nickname}!`,
          message: 'Abra Conversas para começar.',
        });
      } catch {
        // Uma falha de sincronização não deve interromper o canal nem inventar um match.
      } finally {
        resolving.delete(matchId);
      }
    }

    function handleEvent(event: RealtimeEvent): void {
      if (!isCurrent()) return;
      switch (event.type) {
        case 'chat.message.sent':
          applyIncomingMessage(toApiMessage(event.message), userId);
          return;
        case 'match.request.changed':
          if (event.status === 'accepted') {
            void notifyAcceptedMatch(event.matchId);
            return;
          }
          break;
        case 'resync':
          break;
      }
      void refreshMatchesAndConversations().catch(() => undefined);
    }

    // Assina antes de conectar para não perder o primeiro `resync`.
    const unsubscribe = subscribeRealtime(handleEvent);
    startRealtime(myId);
    return () => {
      active = false;
      unsubscribe();
      stopRealtime();
    };
  }, [myId, sessionId]);
}
