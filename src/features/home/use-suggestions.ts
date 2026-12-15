import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';

import { matchQueryKeys } from '@/lib/matches';

import { fetchSuggestions } from './suggestions-service';

export function useSuggestions() {
  const query = useQuery({
    queryKey: matchQueryKeys.suggestions,
    queryFn: ({ signal }) => fetchSuggestions(signal),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const { isStale, refetch } = query;

  // O React Compiler estabiliza o callback enquanto estes valores não mudam.
  useFocusEffect(() => {
    if (isStale) void refetch();
  });

  return query;
}
