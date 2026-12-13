import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import { Platform } from 'react-native';

import { api } from '@/lib/api/client';
import { env } from '@/lib/env';
import { getSession } from '@/lib/session';

import { SessionChangedError, type PickedPhoto, type ProfilePhoto } from './types';

// Contrato do prosa-api (main, 8c59f0b): /v1/me/photos, só do dono da sessão.
type PhotoResponse = { id: number; url: string; position: number };

let storeGeneration = 0;

function originOf(url: string | undefined): string | null {
  const match = url?.match(/^https?:\/\/[^/?#]+/i);
  return match ? match[0].toLowerCase() : null;
}

async function photoHeaders(): Promise<Record<string, string>> {
  // O arquivo da foto exige a mesma sessão que listou: assinatura sozinha não abre.
  const session = await getSession();
  return session ? { Authorization: `Bearer ${session.token}` } : {};
}

function normalizePhoto(photo: PhotoResponse, headers: Record<string, string>): ProfilePhoto {
  const id = String(photo.id);
  // O token só vai para a origem da própria API, mesmo que uma URL aponte para outro lugar.
  const sameOrigin = originOf(photo.url) !== null && originOf(photo.url) === originOf(env.apiUrl);
  return {
    id,
    uri: photo.url,
    position: photo.position,
    headers: sameOrigin ? headers : {},
    cacheKey: `profile-photo-${storeGeneration}-${id}`,
  };
}

/** Uso interno dos hooks para ignorar respostas que pertencem à sessão anterior. */
export function getPhotoStoreGeneration(): number {
  return storeGeneration;
}

/**
 * Fim de sessão ou troca de conta: invalida operações pendentes e descarta da memória as
 * imagens protegidas já carregadas. As fotos não vão para o cache em disco.
 */
export function resetPhotoStore(): void {
  storeGeneration += 1;
  void Image.clearMemoryCache().catch(() => undefined);
}

export async function listMyPhotos(signal?: AbortSignal): Promise<ProfilePhoto[]> {
  const { photos } = await api<{ photos: PhotoResponse[] }>('/v1/me/photos', { signal });
  const headers = await photoHeaders();
  return photos
    .map((photo) => normalizePhoto(photo, headers))
    .sort((a, b) => a.position - b.position);
}

export async function uploadMyPhoto(photo: PickedPhoto): Promise<ProfilePhoto> {
  const generation = storeGeneration;
  const body = new FormData();
  body.append('photo', await photoPart(photo), photo.fileName);
  // Preparar o arquivo é assíncrono: se a conta mudou nesse meio-tempo, a foto não sai.
  if (generation !== storeGeneration) throw new SessionChangedError();
  const { photo: created } = await api<{ photo: PhotoResponse }>('/v1/me/photos', {
    method: 'POST',
    body,
  });
  return normalizePhoto(created, await photoHeaders());
}

/**
 * O `fetch` do Expo (expo/fetch) não aceita a parte `{ uri, name, type }` do FormData do
 * React Native: no aparelho, o arquivo vai como `File` do expo-file-system, que é um Blob.
 * Na web (só preview), a URI do seletor já aponta para um Blob do navegador.
 */
async function photoPart(photo: PickedPhoto): Promise<Blob> {
  if (Platform.OS === 'web') return (await fetch(photo.uri)).blob();
  return new File(photo.uri);
}

export async function deleteMyPhoto(id: string): Promise<void> {
  await api<void>(`/v1/me/photos/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
