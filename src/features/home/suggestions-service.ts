import { api } from '@/lib/api/client';

export type MatchSuggestion = {
  profile_id: number;
  nickname: string;
  age: number;
  city: string | null;
  state: string | null;
  distance_km: number;
};

export async function fetchSuggestions(signal?: AbortSignal): Promise<MatchSuggestion[]> {
  const { suggestions } = await api<{ suggestions: MatchSuggestion[] }>(
    '/v1/me/matches/suggestions',
    { signal },
  );
  return suggestions;
}
