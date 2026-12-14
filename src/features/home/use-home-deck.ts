import { router } from 'expo-router';
import { useRef, useState } from 'react';

import { showToast } from '@/design-system';
import { ApiError, NetworkError } from '@/lib/api/client';
import {
  hasSentInterest,
  InterestUnavailableError,
  ProfileUnavailableError,
  useMatches,
  usePassPerson,
  usePendingRequests,
  useSendInterest,
} from '@/lib/matches';
import { getSocialGeneration } from '@/lib/social/session';

import type { MatchSuggestion } from './suggestions-service';
import { useSuggestions } from './use-suggestions';

export type HomeAction = 'interest' | 'pass';
export type BeforeAdvance = () => Promise<void>;

export function useHomeDeck() {
  const suggestions = useSuggestions();
  const requests = usePendingRequests();
  const matches = useMatches();
  const sendInterest = useSendInterest();
  const passPerson = usePassPerson();
  const [batch, setBatch] = useState<MatchSuggestion[] | null>(null);
  const [handledIds, setHandledIds] = useState(() => new Set<number>());
  const [active, setActive] = useState<{ action: HomeAction; person: MatchSuggestion } | null>(
    null,
  );
  // A trava síncrona cobre dois toques antes do próximo render e também o gesto.
  const locked = useRef(false);
  const acceptedIds = new Set(matches.data?.map((match) => match.person.id));
  if (batch === null && suggestions.data && requests.data && matches.data) {
    setBatch(
      suggestions.data.filter(
        (item) =>
          !hasSentInterest(requests.data, item.profile_id) && !acceptedIds.has(item.profile_id),
      ),
    );
  }

  // O tamanho do lote é estável. Interesses e matches de outra tela contam como vistos.
  // A pessoa em ação fica visível até a saída acabar, mesmo com o cache já revalidado.
  const remaining = (batch ?? []).filter(
    (item) =>
      !handledIds.has(item.profile_id) &&
      (active?.person.profile_id === item.profile_id ||
        (!hasSentInterest(requests.data, item.profile_id) && !acceptedIds.has(item.profile_id))),
  );
  const current = active?.person ?? remaining[0];
  const upcoming = remaining.find((item) => item.profile_id !== current?.profile_id);
  const seen = (batch?.length ?? 0) - remaining.length;
  const busy = active !== null || sendInterest.isPending || passPerson.isPending;
  const loading =
    batch === null && (suggestions.isPending || requests.isPending || matches.isPending);
  const failed =
    (suggestions.isError && !suggestions.data) ||
    (requests.isError && !requests.data) ||
    (matches.isError && !matches.data);

  async function refresh() {
    if (locked.current) return;
    const generation = getSocialGeneration();
    try {
      const [people, pending, accepted] = await Promise.all([
        suggestions.refetch({ cancelRefetch: false }),
        requests.refetch({ cancelRefetch: false }),
        matches.refetch({ cancelRefetch: false }),
      ]);
      if (generation !== getSocialGeneration()) return;
      if (!people.isSuccess || !pending.isSuccess || !accepted.isSuccess) {
        throw new Error('Não deu para atualizar');
      }
      if (locked.current) return;
      const acceptedPeople = new Set(accepted.data.map((match) => match.person.id));
      setBatch(
        people.data.filter(
          (item) =>
            !hasSentInterest(pending.data, item.profile_id) && !acceptedPeople.has(item.profile_id),
        ),
      );
    } catch {
      if (generation !== getSocialGeneration()) return;
      showToast({
        tone: 'error',
        title: 'Não deu para atualizar',
        message: 'Confira sua conexão e tente de novo.',
      });
    }
  }

  async function act(action: HomeAction, beforeAdvance?: BeforeAdvance): Promise<boolean> {
    if (!current || busy || failed || locked.current) return false;
    const generation = getSocialGeneration();
    const person = current;
    locked.current = true;
    setActive({ action, person });

    async function advance() {
      await beforeAdvance?.();
      if (generation !== getSocialGeneration()) return false;
      setHandledIds((ids) => new Set(ids).add(person.profile_id));
      return true;
    }

    try {
      if (action === 'pass') {
        // PROPOSTA: sem rota de passar no back-end; sem pedido recebido, oculta só na sessão.
        await passPerson.mutateAsync(person.profile_id);
        if (generation !== getSocialGeneration()) return false;
        const advanced = await advance();
        return generation === getSocialGeneration() && advanced;
      }

      const request = await sendInterest.mutateAsync(person.profile_id);
      if (generation !== getSocialGeneration()) return false;
      const advanced = await advance();
      if (generation !== getSocialGeneration() || !advanced) return false;
      if (request.status === 'accepted') {
        router.push({
          pathname: '/match/[personId]',
          params: { personId: person.profile_id, nickname: request.person.nickname },
        });
      } else {
        showToast({
          tone: 'info',
          title: 'Interesse enviado',
          message: `Se ${person.nickname} também quiser conhecer você, a conversa abre.`,
        });
      }
      return true;
    } catch (error) {
      if (generation !== getSocialGeneration()) return false;
      if (
        action === 'interest' &&
        (error instanceof InterestUnavailableError ||
          error instanceof ProfileUnavailableError ||
          (error instanceof ApiError && (error.status === 404 || error.status === 409)))
      ) {
        const advanced = await advance();
        if (generation !== getSocialGeneration() || !advanced) return false;
        showToast({
          tone: 'info',
          title: 'Essa pessoa não está mais disponível.',
          message: 'Continue conhecendo pessoas.',
        });
        if (error instanceof ApiError && error.status === 404) void suggestions.refetch();
        return true;
      }
      showToast({
        tone: 'error',
        title: action === 'pass' ? 'Não deu para passar' : 'Não deu para enviar o interesse',
        message:
          (error instanceof ApiError && error.status === 429) ||
          (action === 'interest' && error instanceof NetworkError)
            ? 'Espere um pouco antes de tentar de novo.'
            : error instanceof NetworkError
              ? 'Confira sua conexão e tente de novo.'
              : 'Tente de novo em instantes.',
      });
      return false;
    } finally {
      locked.current = false;
      setActive(null);
    }
  }

  return {
    current,
    upcoming,
    position: seen + 1,
    total: batch?.length ?? 0,
    exhausted:
      batch !== null &&
      !current &&
      (batch.length > 0 || (suggestions.data?.length ?? 0) > 0 || handledIds.size > 0),
    loading,
    failed,
    refreshing: suggestions.isFetching || requests.isFetching || matches.isFetching,
    busy,
    activeAction: active?.action,
    refresh,
    act,
  };
}
