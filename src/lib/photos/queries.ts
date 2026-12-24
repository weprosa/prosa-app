import {
  useMutation,
  useQuery,
  useQueryClient,
  type MutationFunctionContext,
  type QueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import {
  deleteMyPhoto,
  getPhotoStoreGeneration,
  listMyPhotos,
  uploadMyPhoto,
} from './photos-service';
import { SessionChangedError, type PickedPhoto, type ProfilePhoto } from './types';

export const photosQueryKey = ['me', 'photos'] as const;

// Uma operação na fila não pode enviar fotos depois da troca de sessão.
const mutationGenerations = new WeakMap<MutationFunctionContext, number>();

function assertCurrentMutation(context: MutationFunctionContext): void {
  if (mutationGenerations.get(context) !== getPhotoStoreGeneration()) {
    throw new SessionChangedError();
  }
}

// As URLs assinadas valem 1 h: a lista fica fresca por bem menos que isso.
const PHOTOS_STALE_MS = 20 * 60 * 1000;
// Uma foto que não abre (URL vencida, token renovado) pede URLs novas, no máximo uma vez por minuto.
const RELOAD_INTERVAL_MS = 60 * 1000;
let lastReloadAt = 0;

export function useMyPhotos(): UseQueryResult<ProfilePhoto[], Error> {
  return useQuery({
    queryKey: photosQueryKey,
    queryFn: ({ signal }) => listMyPhotos(signal),
    staleTime: PHOTOS_STALE_MS,
  });
}

/** Para o `onError` da imagem: busca URLs e cabeçalho novos, sem entrar em laço. */
export function useReloadExpiredPhotos(): () => void {
  const queryClient = useQueryClient();
  return () => {
    const now = Date.now();
    if (now - lastReloadAt < RELOAD_INTERVAL_MS) return;
    lastReloadAt = now;
    void queryClient.invalidateQueries({ queryKey: photosQueryKey });
  };
}

/** A resposta pode ter se perdido depois de o servidor mudar as fotos: relê a lista. */
function reloadAfterFailure(queryClient: QueryClient, generation: number | undefined): void {
  if (generation !== getPhotoStoreGeneration()) return;
  void queryClient.invalidateQueries({ queryKey: photosQueryKey });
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
    onError: (_error, _input, generation) => reloadAfterFailure(queryClient, generation),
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
    onError: (_error, _input, generation) => reloadAfterFailure(queryClient, generation),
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
