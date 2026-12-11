import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';

type Religion = { id: number; name: string; sort_order: number };
type ReligionsResponse = { religions: Religion[] };

const CATALOG_CACHE_MS = 24 * 60 * 60 * 1000;

/** Catálogo público: IDs vêm do servidor, pois o seeder identifica cada religião pelo nome. */
export function useReligions() {
  return useQuery({
    queryKey: ['religions'],
    queryFn: async ({ signal }) => {
      const { religions } = await api<ReligionsResponse>('/v1/religions', { auth: false, signal });
      return [...religions].sort((a, b) => a.sort_order - b.sort_order);
    },
    staleTime: CATALOG_CACHE_MS,
    gcTime: CATALOG_CACHE_MS,
  });
}
