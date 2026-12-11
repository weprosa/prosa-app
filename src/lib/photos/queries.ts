import {
  useMutation,
  useQuery,
  useQueryClient,
  type MutationFunctionContext,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import {
  deleteMyPhoto,
  getPhotoStoreGeneration,
  listMyPhotos,
  uploadMyPhoto,
} from './photos-service';
import type { PickedPhoto, ProfilePhoto } from './types';

export const photosQueryKey = ['me', 'photos'] as const;

// Uma operação na fila não pode enviar fotos depois da troca de sessão.
const mutationGenerations = new WeakMap<MutationFunctionContext, number>();

function assertCurrentMutation(context: MutationFunctionContext): void {
  if (mutationGenerations.get(context) !== getPhotoStoreGeneration()) {
    throw new Error('Sua sessão mudou. Entre de novo para continuar.');
  }
}

export function useMyPhotos(): UseQueryResult<ProfilePhoto[], Error> {
  return useQuery({ queryKey: photosQueryKey, queryFn: ({ signal }) => listMyPhotos(signal) });
}

export function useUploadMyPhoto(): UseMutationResult<ProfilePhoto, Error, PickedPhoto, number> {
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: 'profile-photos' },
    mutationFn: (photo, context) => {
      assertCurrentMutation(context);
      return uploadMyPhoto(photo);
    },
    onMutate: async (_photo, context) => {
      const generation = getPhotoStoreGeneration();
      mutationGenerations.set(context, generation);
      await queryClient.cancelQueries({ queryKey: photosQueryKey });
      return generation;
    },
    onSuccess: async (photo, _input, generation) => {
      if (generation !== getPhotoStoreGeneration()) return;
      await queryClient.cancelQueries({ queryKey: photosQueryKey });
      if (generation !== getPhotoStoreGeneration()) return;
      const current = queryClient.getQueryData<ProfilePhoto[]>(photosQueryKey);
      if (!current) {
        return queryClient.invalidateQueries({ queryKey: photosQueryKey });
      }
      queryClient.setQueryData<ProfilePhoto[]>(photosQueryKey, (photos = []) =>
        [...photos.filter((item) => item.id !== photo.id), photo].sort(
          (a, b) => a.position - b.position,
        ),
      );
    },
  });
}

export function useDeleteMyPhoto(): UseMutationResult<void, Error, string, number> {
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: 'profile-photos' },
    mutationFn: (id, context) => {
      assertCurrentMutation(context);
      return deleteMyPhoto(id);
    },
    onMutate: async (_id, context) => {
      const generation = getPhotoStoreGeneration();
      mutationGenerations.set(context, generation);
      await queryClient.cancelQueries({ queryKey: photosQueryKey });
      return generation;
    },
    onSuccess: async (_result, id, generation) => {
      if (generation !== getPhotoStoreGeneration()) return;
      await queryClient.cancelQueries({ queryKey: photosQueryKey });
      if (generation !== getPhotoStoreGeneration()) return;
      queryClient.setQueryData<ProfilePhoto[]>(photosQueryKey, (photos) =>
        photos
          ?.filter((photo) => photo.id !== id)
          .map((photo, position) => ({ ...photo, position })),
      );
    },
  });
}
