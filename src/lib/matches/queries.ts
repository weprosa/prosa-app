import {
  useMutation,
  useQuery,
  useQueryClient,
  type MutationFunctionContext,
  type QueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import {
  assertMatchGeneration,
  fetchRequests,
  getMatchGeneration,
  resetMatchState,
  respondToRequest,
  sendInterest,
} from '@/lib/matches/matches-service';
import type { MatchRequest } from '@/lib/matches/types';
import { queryClient } from '@/lib/query-client';

export const matchQueryKeys = {
  all: ['matches'] as const,
  pending: ['matches', 'pending'] as const,
  accepted: ['matches', 'accepted'] as const,
};

const mutationGenerations = new WeakMap<MutationFunctionContext, number>();

function beginMutation(context: MutationFunctionContext): void {
  mutationGenerations.set(context, getMatchGeneration());
}

function isCurrentMutation(context: MutationFunctionContext): boolean {
  return mutationGenerations.get(context) === getMatchGeneration();
}

function assertCurrentMutation(context: MutationFunctionContext): void {
  const generation = mutationGenerations.get(context);
  if (generation === undefined) {
    throw new Error('Não foi possível iniciar o pedido. Tente de novo.');
  }
  assertMatchGeneration(generation);
}

/** Cancela também sugestões, que compartilham o prefixo de matches. */
export function resetMatchStore(): void {
  resetMatchState();
  void queryClient.cancelQueries({ queryKey: matchQueryKeys.all });
  queryClient.removeQueries({ queryKey: matchQueryKeys.all });
}

export function usePendingRequests(): UseQueryResult<MatchRequest[], Error> {
  return useQuery({
    queryKey: matchQueryKeys.pending,
    queryFn: ({ signal }) => fetchRequests('pending', signal),
  });
}

export function useMatches(): UseQueryResult<MatchRequest[], Error> {
  return useQuery({
    queryKey: matchQueryKeys.accepted,
    queryFn: ({ signal }) => fetchRequests('accepted', signal),
  });
}

async function cacheRequest(
  client: QueryClient,
  request: MatchRequest,
  context: MutationFunctionContext,
): Promise<void> {
  if (!isCurrentMutation(context)) return;
  await Promise.all([
    client.cancelQueries({ queryKey: matchQueryKeys.pending }),
    client.cancelQueries({ queryKey: matchQueryKeys.accepted }),
  ]);
  if (!isCurrentMutation(context)) return;

  client.setQueryData<MatchRequest[]>(matchQueryKeys.pending, (current) => {
    const remaining = current?.filter((item) => item.id !== request.id);
    return request.status === 'pending' ? [request, ...(remaining ?? [])] : remaining;
  });
  if (request.status === 'accepted') {
    client.setQueryData<MatchRequest[]>(matchQueryKeys.accepted, (current = []) => [
      request,
      ...current.filter((item) => item.id !== request.id),
    ]);
  }
  // Revalida listas parciais criadas pela mutação e as sugestões do mesmo prefixo.
  await client.invalidateQueries({ queryKey: matchQueryKeys.all });
}

export function useSendInterest(): UseMutationResult<MatchRequest, Error, number> {
  const client = useQueryClient();
  return useMutation({
    scope: { id: 'match-requests' },
    onMutate: (_personId, context) => beginMutation(context),
    mutationFn: (personId, context) => {
      assertCurrentMutation(context);
      return sendInterest(personId);
    },
    onSuccess: (request, _personId, _result, context) => cacheRequest(client, request, context),
  });
}

export function usePassPerson(): UseMutationResult<{ declined: boolean }, Error, number> {
  const client = useQueryClient();
  return useMutation({
    // Enviar e passar não podem aplicar respostas fora de ordem à mesma pessoa.
    scope: { id: 'match-requests' },
    onMutate: (_personId, context) => beginMutation(context),
    mutationFn: async (personId, context) => {
      assertCurrentMutation(context);
      const receivedRequest = (requests: MatchRequest[] | undefined) =>
        requests?.find(
          (request) =>
            request.person.id === personId &&
            request.direction === 'received' &&
            request.status === 'pending',
        );
      const cached = receivedRequest(client.getQueryData<MatchRequest[]>(matchQueryKeys.pending));
      const request = cached ?? receivedRequest(await fetchRequests('pending'));
      // A busca pode terminar depois de sair da conta: nesse caso, não envia o PATCH.
      assertCurrentMutation(context);
      if (!request) return { declined: false };

      const declined = await respondToRequest(request.id, 'declined');
      assertCurrentMutation(context);
      await cacheRequest(client, declined, context);
      return { declined: declined.status === 'declined' };
    },
  });
}
