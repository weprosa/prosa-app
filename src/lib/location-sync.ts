/** Sincronização pontual de localização, com consentimento e deduplicação em memória. */
import * as Location from 'expo-location';
import { Platform } from 'react-native';

import { api } from '@/lib/api/client';
import { readRoundedCoordinates } from '@/lib/location';
import { ensureLocationPermission, type PermissionResult } from '@/lib/permissions';
import { getSession, isExpired } from '@/lib/session';

/**
 * Contrato proposto (docs/adr/0014): desligado até o back-end publicar `PUT /v1/me/location`.
 * Enquanto isso, a posição vai pela rota confirmada `PUT /v1/me/onboarding/profile`.
 */
export const LOCATION_API_ENABLED = false;

export type LocationSyncStatus =
  /** Posição lida e enviada ao servidor. */
  | 'sent'
  /** Mesma posição (2 casas) enviada há pouco: nada a fazer. */
  | 'unchanged'
  /** Sem sessão válida: nada a enviar. */
  | 'no-session'
  /** O servidor ainda não marcou o onboarding como concluído: nada a enviar. */
  | 'onboarding-incomplete'
  | 'denied'
  | 'blocked'
  /** Sem GPS, timeout ou serviço de localização desligado. */
  | 'unavailable'
  /** Erro de rede ou da API ao enviar. */
  | 'failed';

export type LocationSyncResult =
  | { status: 'sent'; latitude: number; longitude: number }
  | { status: Exclude<LocationSyncStatus, 'sent'> };

export type LocationSyncOptions = {
  /**
   * true só quando a tela acabou de explicar o motivo (fim do onboarding).
   * false (abertura do app, volta do segundo plano): nunca mostra o diálogo do sistema.
   */
  prompt: boolean;
  /** Ignora o intervalo mínimo entre envios. */
  force?: boolean;
  signal?: AbortSignal;
};

/** Campos de `GET /v1/me/onboarding` usados aqui (ADR 0008). */
type OnboardingProfile = {
  onboarding_completed?: boolean;
  nickname: string | null;
  birth_date: string | null;
  gender_identity: string | null;
  postal_code: string | null;
  street: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
};

type OnboardingProfileResponse = { user: OnboardingProfile };

type Coordinates = { latitude: number; longitude: number };

const SYNC_INTERVAL_MS = 10 * 60 * 1000;
const PERMISSION_TIMEOUT_MS = 15_000;

let lastSent: { latitude: number; longitude: number; sentAt: number } | null = null;
let inFlight: Promise<LocationSyncResult> | null = null;
/** `onboarding_completed` só volta a false trocando de conta, então guardamos o true. */
let onboardingCompleted = false;
/** Se a operação em andamento pode mostrar o diálogo de permissão. */
let inFlightPrompts = false;
let generation = 0;

/** Limpa a deduplicação e invalida operações pendentes ao encerrar ou trocar a sessão. */
export function resetLocationSync(): void {
  lastSent = null;
  onboardingCompleted = false;
  inFlight = null;
  generation += 1;
}

async function readPermission(prompt: boolean): Promise<PermissionResult> {
  if (prompt) return ensureLocationPermission();

  const permission = await Location.getForegroundPermissionsAsync();
  if (permission.granted) return 'granted';
  return permission.canAskAgain ? 'denied' : 'blocked';
}

async function checkPermission(prompt: boolean): Promise<PermissionResult> {
  if (Platform.OS !== 'web') return readPermission(prompt);

  // Na web, o pedido de permissão pode ficar esperando uma posição do navegador.
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      readPermission(prompt),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Tempo de localização esgotado.')),
          PERMISSION_TIMEOUT_MS,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function performSync(
  { prompt, force = false, signal }: LocationSyncOptions,
  currentGeneration: number,
): Promise<LocationSyncResult> {
  try {
    const session = await getSession();
    if (currentGeneration !== generation) return { status: 'no-session' };
    if (!session || isExpired(session)) {
      resetLocationSync();
      return { status: 'no-session' };
    }
    if (signal?.aborted) return { status: 'failed' };

    // A posição só interessa depois do onboarding. Antes disso, nem pedimos permissão
    // nem lemos o GPS.
    let profile: OnboardingProfile | null = null;
    if (!onboardingCompleted) {
      try {
        const { user } = await api<OnboardingProfileResponse>('/v1/me/onboarding', { signal });
        if (currentGeneration !== generation) return { status: 'no-session' };
        if (user.onboarding_completed !== true) return { status: 'onboarding-incomplete' };
        onboardingCompleted = true;
        profile = user;
      } catch {
        return { status: 'failed' };
      }
    }

    const permission = await checkPermission(prompt);
    if (currentGeneration !== generation) return { status: 'no-session' };
    if (permission !== 'granted') return { status: permission };
    if (signal?.aborted) return { status: 'failed' };

    const coordinates = await readRoundedCoordinates();
    if (currentGeneration !== generation) return { status: 'no-session' };
    if (signal?.aborted) return { status: 'failed' };

    if (
      !force &&
      lastSent &&
      coordinates.latitude === lastSent.latitude &&
      coordinates.longitude === lastSent.longitude &&
      Date.now() - lastSent.sentAt < SYNC_INTERVAL_MS
    ) {
      return { status: 'unchanged' };
    }

    try {
      const changed = await sendCoordinates(coordinates, profile, signal);
      if (currentGeneration !== generation) return { status: 'no-session' };
      if (signal?.aborted) return { status: 'failed' };

      lastSent = { ...coordinates, sentAt: Date.now() };
      return changed ? { status: 'sent', ...coordinates } : { status: 'unchanged' };
    } catch {
      return { status: 'failed' };
    }
  } catch {
    return { status: signal?.aborted ? 'failed' : 'unavailable' };
  }
}

/**
 * Grava a posição no servidor. Devolve false quando o servidor já tinha a mesma posição.
 *
 * Provisório (ADR 0014): sem `PUT /v1/me/location`, reenviamos o perfil salvo com as
 * coordenadas novas. A rota exige apelido, nascimento e gênero, e o PUT sem endereço o
 * apagaria, por isso todos os campos vêm de uma leitura recente de `GET /v1/me/onboarding`.
 */
async function sendCoordinates(
  coordinates: Coordinates,
  savedProfile: OnboardingProfile | null,
  signal?: AbortSignal,
): Promise<boolean> {
  if (LOCATION_API_ENABLED) {
    await api<unknown>('/v1/me/location', { method: 'PUT', body: coordinates, signal });
    return true;
  }

  const profile =
    savedProfile ?? (await api<OnboardingProfileResponse>('/v1/me/onboarding', { signal })).user;
  if (profile.latitude === coordinates.latitude && profile.longitude === coordinates.longitude) {
    return false;
  }
  if (!profile.nickname || !profile.birth_date || !profile.gender_identity) {
    throw new Error('Perfil incompleto: não dá para reenviar as coordenadas.');
  }
  if (signal?.aborted) throw new Error('Envio cancelado.');

  await api<unknown>('/v1/me/onboarding/profile', {
    method: 'PUT',
    body: {
      nickname: profile.nickname,
      birth_date: profile.birth_date,
      gender_identity: profile.gender_identity,
      postal_code: profile.postal_code,
      street: profile.street,
      neighborhood: profile.neighborhood,
      city: profile.city,
      state: profile.state,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    },
    signal,
  });
  return true;
}

/**
 * Lê a posição atual e envia ao back-end. Nunca lança erro; chamadas simultâneas se juntam.
 * Um pedido com `prompt` não herda o resultado de um envio silencioso em andamento (que nunca
 * mostra o diálogo): espera ele terminar e roda o seu.
 */
export function syncLocation(options: LocationSyncOptions): Promise<LocationSyncResult> {
  if (inFlight && (inFlightPrompts || !options.prompt)) return inFlight;

  const currentGeneration = generation;
  const operation = (inFlight ?? Promise.resolve())
    .then(() => performSync(options, currentGeneration))
    .finally(() => {
      // Uma operação invalidada não pode apagar a promessa de uma sessão nova.
      if (inFlight === operation) inFlight = null;
    });
  inFlight = operation;
  inFlightPrompts = options.prompt;
  return operation;
}
