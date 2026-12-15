import { api } from '@/lib/api/client';

export type MatchStatus = 'pending' | 'accepted' | 'declined';

/** Pedido de match como a API devolve (`ProfileMatchResource`). */
export type MatchRequest = {
  id: number;
  status: MatchStatus;
  /** `sent`: você demonstrou interesse; `received`: a outra pessoa demonstrou. */
  direction: 'sent' | 'received';
  profile: { id: number; nickname: string | null };
};

/**
 * Demonstra interesse ("Quero conhecer"). Se a outra pessoa já tinha demonstrado
 * interesse por você, a API devolve o pedido já `accepted`: é o match.
 * 404: a pessoa não está mais entre suas sugestões. 409: o pedido foi recusado.
 */
export async function sendMatchRequest(recipientId: number): Promise<MatchRequest> {
  const { data } = await api<{ data: MatchRequest }>('/v1/me/match-requests', {
    method: 'POST',
    body: { recipient_id: recipientId },
  });
  return data;
}

/** Pedidos pendentes, enviados e recebidos. Só a primeira página (20 itens) da API. */
export async function fetchPendingMatchRequests(signal?: AbortSignal): Promise<MatchRequest[]> {
  const { data } = await api<{ data: MatchRequest[] }>('/v1/me/match-requests', { signal });
  return data;
}
