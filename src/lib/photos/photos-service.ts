import { api } from '@/lib/api/client';
import { CONTRACT_READY } from '@/lib/api/pending-contract';

import { MAX_PROFILE_PHOTOS, UserFacingError, type PickedPhoto, type ProfilePhoto } from './types';
import { resetLocalVisibility } from './visibility-store';

type PhotoResponse = { id: number | string; url: string; position: number };

// PROPOSTA: fotos próprias ficam em memória até o contrato da API ser confirmado.
let localPhotos: ProfilePhoto[] = [];
let photoSequence = 0;
let storeGeneration = 0;

function normalizePhoto(photo: PhotoResponse): ProfilePhoto {
  return { id: String(photo.id), uri: photo.url, position: photo.position };
}

/** Uso interno dos hooks para ignorar respostas que pertencem à sessão anterior. */
export function getPhotoStoreGeneration(): number {
  return storeGeneration;
}

/** Fim de sessão: apaga fotos e visibilidade guardadas só no aparelho. */
export function resetPhotoStore(): void {
  localPhotos = [];
  storeGeneration += 1;
  resetLocalVisibility();
}

export async function listMyPhotos(signal?: AbortSignal): Promise<ProfilePhoto[]> {
  if (CONTRACT_READY.photos) {
    const { photos } = await api<{ photos: PhotoResponse[] }>('/v1/me/photos', { signal });
    return photos.map(normalizePhoto).sort((a, b) => a.position - b.position);
  }

  return localPhotos.map((photo) => ({ ...photo }));
}

export async function uploadMyPhoto(photo: PickedPhoto): Promise<ProfilePhoto> {
  if (CONTRACT_READY.photos) {
    const body = new FormData();
    // O runtime nativo aceita URI; os tipos DOM do FormData conhecem apenas Blob.
    const file = { uri: photo.uri, name: photo.fileName, type: photo.mimeType };
    body.append('photo', file as unknown as Blob);
    const { photo: created } = await api<{ photo: PhotoResponse }>('/v1/me/photos', {
      method: 'POST',
      body,
    });
    return normalizePhoto(created);
  }

  if (localPhotos.length >= MAX_PROFILE_PHOTOS) {
    throw new UserFacingError(
      'Você pode adicionar até 6 fotos. Remova uma antes de adicionar outra.',
    );
  }
  const uploaded: ProfilePhoto = {
    id: `local-${++photoSequence}`,
    uri: photo.uri,
    position: localPhotos.length,
  };
  localPhotos = [...localPhotos, uploaded];
  return { ...uploaded };
}

export async function deleteMyPhoto(id: string): Promise<void> {
  if (CONTRACT_READY.photos) {
    await api<void>(`/v1/me/photos/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return;
  }

  localPhotos = localPhotos
    .filter((photo) => photo.id !== id)
    .map((photo, position) => ({ ...photo, position }));
}
