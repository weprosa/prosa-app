import { api, ApiError } from '@/lib/api/client';
import type { MatchRequest, MatchStatus } from '@/lib/matches/types';

const MAX_PAGES = 10;
let storeGeneration = 0;

export class InterestUnavailableError extends ApiError {
  constructor() {
    super('Essa pessoa não está mais disponível.', 409);
    this.name = 'InterestUnavailableError';
  }
}

export class ProfileUnavailableError extends ApiError {
  constructor() {
    super('Essa pessoa não está mais disponível.', 404);
    this.name = 'ProfileUnavailableError';
  }
}

/** Uso interno: uma resposta antiga não pode atravessar a troca de conta. */
export function getMatchGeneration(): number {
  return storeGeneration;
}

export function resetMatchState(): void {
  storeGeneration += 1;
}

export function assertMatchGeneration(generation: number): void {
  if (generation !== storeGeneration) {
    throw new Error('Sua sessão mudou. Entre de novo para continuar.');
  }
}

function rethrowMatchError(error: unknown): never {
  if (error instanceof ApiError) {
    if (error.status === 409) throw new InterestUnavailableError();
    if (error.status === 404) throw new ProfileUnavailableError();
    if (error.status === 429) {
      throw new ApiError('Espere um pouco antes de tentar de novo.', 429);
    }
  }
  throw error;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function normalizeRequest(value: unknown): MatchRequest | undefined {
  if (
    !isRecord(value) ||
    !isId(value.id) ||
    (value.status !== 'pending' && value.status !== 'accepted' && value.status !== 'declined') ||
    (value.direction !== 'sent' && value.direction !== 'received') ||
    !isRecord(value.profile) ||
    !isId(value.profile.id) ||
    typeof value.profile.nickname !== 'string'
  ) {
    return undefined;
  }

  return {
    id: value.id,
    status: value.status,
    direction: value.direction,
    person: { id: value.profile.id, nickname: value.profile.nickname },
  };
}

async function changeRequest(
  path: string,
  method: 'POST' | 'PATCH',
  body: { recipient_id: number } | { status: 'accepted' | 'declined' },
): Promise<MatchRequest> {
  const generation = storeGeneration;
  try {
    const response = await api<unknown>(path, { method, body });
    assertMatchGeneration(generation);
    const request = isRecord(response) ? normalizeRequest(response.data) : undefined;
    // Uma mutação precisa de confirmação válida; não inventa um pedido no cache.
    if (!request) {
      throw new Error('Não foi possível confirmar o pedido. Tente de novo.');
    }
    return request;
  } catch (error) {
    rethrowMatchError(error);
  }
}

export function sendInterest(personId: number): Promise<MatchRequest> {
  return changeRequest('/v1/me/match-requests', 'POST', { recipient_id: personId });
}

export function respondToRequest(
  matchId: number,
  status: 'accepted' | 'declined',
): Promise<MatchRequest> {
  return changeRequest(`/v1/me/match-requests/${encodeURIComponent(matchId)}`, 'PATCH', { status });
}

/** Compartilha a paginação com os hooks, que também passam o sinal de cancelamento. */
export async function fetchRequests(
  status: Exclude<MatchStatus, 'declined'>,
  signal?: AbortSignal,
): Promise<MatchRequest[]> {
  const generation = storeGeneration;
  const path = status === 'pending' ? '/v1/me/match-requests' : '/v1/me/matches';
  const requests = new Map<number, MatchRequest>();
  const visitedCursors = new Set<string>();
  let cursor: string | undefined;

  try {
    for (let page = 0; page < MAX_PAGES; page += 1) {
      assertMatchGeneration(generation);
      signal?.throwIfAborted();
      const response = await api<unknown>(
        cursor ? `${path}?cursor=${encodeURIComponent(cursor)}` : path,
        { signal },
      );
      assertMatchGeneration(generation);
      signal?.throwIfAborted();
      if (!isRecord(response) || !Array.isArray(response.data)) {
        throw new Error('Não foi possível carregar os pedidos. Tente de novo.');
      }
      for (const item of response.data) {
        const request = normalizeRequest(item);
        if (request?.status === status) requests.set(request.id, request);
      }

      const nextCursor = isRecord(response.meta) ? response.meta.next_cursor : undefined;
      if (typeof nextCursor !== 'string' || !nextCursor || visitedCursors.has(nextCursor)) break;
      visitedCursors.add(nextCursor);
      cursor = nextCursor;
    }
    return [...requests.values()];
  } catch (error) {
    rethrowMatchError(error);
  }
}

export function listPendingRequests(): Promise<MatchRequest[]> {
  return fetchRequests('pending');
}

export function listMatches(): Promise<MatchRequest[]> {
  return fetchRequests('accepted');
}
