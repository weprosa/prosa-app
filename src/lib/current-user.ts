import { queryOptions, useQuery, type UseQueryResult } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { assertSocialGeneration, getSocialGeneration } from '@/lib/social/session';

export const currentUserQueryKey = ['auth', 'current-user'] as const;

export async function fetchCurrentUserId(signal?: AbortSignal): Promise<number> {
  const generation = getSocialGeneration();
  const { user } = await api<{ user: { id: number } }>('/v1/auth/user', { signal });
  assertSocialGeneration(generation);
  return user.id;
}

export const currentUserQueryOptions = queryOptions({
  queryKey: currentUserQueryKey,
  queryFn: ({ signal }) => fetchCurrentUserId(signal),
  staleTime: Infinity,
  networkMode: 'always',
});

export function useCurrentUserId(): UseQueryResult<number, Error> {
  return useQuery(currentUserQueryOptions);
}
