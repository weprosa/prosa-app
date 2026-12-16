import type { MatchRequest } from '@/lib/matches/types';

export function findRequestFor(
  requests: MatchRequest[] | undefined,
  personId: number,
): MatchRequest | undefined {
  return requests?.find((request) => request.person.id === personId);
}

export function hasSentInterest(requests: MatchRequest[] | undefined, personId: number): boolean {
  return (
    requests?.some(
      (request) =>
        request.person.id === personId &&
        request.direction === 'sent' &&
        request.status === 'pending',
    ) ?? false
  );
}
