import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError } from '@/lib/api/client';

import {
  fetchPendingMatchRequests,
  sendMatchRequest,
  type MatchRequest,
} from './match-requests-service';

export const matchQueryKeys = {
  all: ['matches'] as const,
  suggestions: ['matches', 'suggestions'] as const,
  pendingRequests: ['matches', 'requests', 'pending'] as const,
};

export function usePendingMatchRequests() {
  return useQuery({
    queryKey: matchQueryKeys.pendingRequests,
    queryFn: ({ signal }) => fetchPendingMatchRequests(signal),
    staleTime: 60 * 1000,
  });
}

/** IDs de perfis para quem você já demonstrou interesse e que ainda não responderam. */
export function sentInterestIds(requests: readonly MatchRequest[] | undefined): Set<number> {
  return new Set(
    (requests ?? [])
      .filter((request) => request.direction === 'sent' && request.status === 'pending')
      .map((request) => request.profile.id),
  );
}

export function useSendInterest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendMatchRequest,
    onSuccess: (request) => {
      if (request.status === 'pending') {
        queryClient.setQueryData<MatchRequest[]>(matchQueryKeys.pendingRequests, (current) => [
          request,
          ...(current ?? []).filter((item) => item.id !== request.id),
        ]);
        return;
      }
      // Match feito: a API tira a pessoa das sugestões e do que está pendente.
      void queryClient.invalidateQueries({ queryKey: matchQueryKeys.all });
    },
  });
}

/** A pessoa saiu das suas sugestões (404) ou o pedido já foi recusado (409). */
export function isUnavailableForInterest(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.status === 409);
}
