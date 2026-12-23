import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { router, useIsFocused, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { getPhotoStoreGeneration } from '@/lib/photos';
import { SessionChangedError, UserFacingError } from '@/lib/photos/types';
import { paramString } from '@/lib/route-params';

import { showOnboardingError } from '@/features/onboarding/onboarding-errors';
import {
  completeOnboarding,
  fetchOnboarding,
  updateLifestyle,
  updatePhotoVisibility,
  updatePreferences,
  updateProfile,
  type LifestyleInput,
  type OnboardingUser,
  type PhotoVisibility,
  type PreferencesInput,
  type ProfileInput,
  type TargetGender,
} from '@/features/onboarding/onboarding-service';

export const onboardingQueryKey = ['me', 'onboarding'] as const;
export type SaveProfileInput = ProfileInput & { target_genders: TargetGender[] };

export type CompleteOnboardingStep = {
  completeStep: () => void;
  /** Verdadeiro do pedido de navegação até a etapa voltar a ter foco: mantém o botão carregando. */
  navigating: boolean;
};

/**
 * No primeiro acesso avança; em edição atualiza o perfil e retorna à tela de origem.
 * `editNextHref` encadeia outra etapa em edição (preferências → estilo de vida) sem empilhar.
 * Uma trava síncrona impede navegações repetidas até o refoco; falhas liberam nova tentativa.
 * `navigating` cobre o intervalo entre o fim do salvamento e a tela nova, em que o botão
 * voltaria a "Continuar" e convidaria um segundo envio.
 */
export function useCompleteOnboardingStep(
  nextHref: Href,
  editNextHref?: Href,
): CompleteOnboardingStep {
  const isEditing = useIsEditingOnboarding();
  const queryClient = useQueryClient();
  const isFocused = useIsFocused();
  const navigatingLock = useRef(false);
  const [navigating, setNavigating] = useState(false);
  const [wasFocused, setWasFocused] = useState(isFocused);

  // Ao recuperar o foco (Voltar da etapa seguinte), o botão deixa de carregar.
  if (isFocused !== wasFocused) {
    setWasFocused(isFocused);
    if (isFocused) setNavigating(false);
  }

  useEffect(() => {
    // A trava dura até voltar à etapa, inclusive depois que a mutação termina.
    if (isFocused) navigatingLock.current = false;
  }, [isFocused]);

  const completeStep = () => {
    if (navigatingLock.current || !isFocused) return;
    navigatingLock.current = true;
    setNavigating(true);
    try {
      if (isEditing) {
        void queryClient.invalidateQueries({ queryKey: ['me'] });
        if (editNextHref) router.replace(editNextHref);
        else if (router.canGoBack()) router.back();
        else router.replace('/profile');
        return;
      }

      router.push(nextHref);
    } catch (error) {
      navigatingLock.current = false;
      setNavigating(false);
      throw error;
    }
  };

  return { completeStep, navigating };
}

/** Modo de edição das etapas, aberto pelo Meu perfil e por Configurações com `edit=1`. */
export function useIsEditingOnboarding(): boolean {
  const { edit } = useLocalSearchParams<{ edit?: string | string[] }>();
  return paramString(edit) === '1';
}

/** `alwaysRefetch` relê o servidor ao montar, mesmo com dados em cache. */
export function useOnboarding({ alwaysRefetch = false } = {}): UseQueryResult<OnboardingUser> {
  return useQuery({
    queryKey: onboardingQueryKey,
    queryFn: ({ signal }) => fetchOnboarding(signal),
    // Preserva o interesse em memória entre as etapas, até salvar as preferências.
    staleTime: Infinity,
    refetchOnMount: alwaysRefetch ? 'always' : true,
  });
}

export function useSaveProfile(): UseMutationResult<OnboardingUser, Error, SaveProfileInput> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ target_genders, ...profile }) => saveProfileAndInterest(profile, target_genders),
    onSuccess: (user) => {
      queryClient.setQueryData<OnboardingUser>(onboardingQueryKey, user);
    },
  });
}

async function saveProfileAndInterest(
  profile: ProfileInput,
  target_genders: TargetGender[],
): Promise<OnboardingUser> {
  const user = await updateProfile(profile);
  const preferences = user.preferences;
  if (preferences.relationship_intention !== null) {
    const currentGenders = preferences.target_genders;
    const interestChanged =
      currentGenders?.length !== target_genders.length ||
      target_genders.some((gender) => !currentGenders?.includes(gender));
    if (!interestChanged) return user;

    const { minimum_age, maximum_age, maximum_distance_km, target_child_situation } = preferences;
    if (
      minimum_age === null ||
      maximum_age === null ||
      maximum_distance_km === null ||
      target_child_situation === null
    ) {
      throw new UserFacingError(
        'Suas preferências estão incompletas. Revise o que você busca antes de salvar.',
      );
    }
    return updatePreferences({
      minimum_age,
      maximum_age,
      maximum_distance_km,
      relationship_intention: preferences.relationship_intention,
      target_child_situation,
      target_genders,
    });
  }

  // Antes da etapa 2, o interesse continua apenas como rascunho em memória.
  return {
    ...user,
    preferences: { ...user.preferences, target_genders: [...target_genders] },
  };
}

export function useSavePreferences(): UseMutationResult<OnboardingUser, Error, PreferencesInput> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updatePreferences,
    onSuccess: (user) => {
      queryClient.setQueryData<OnboardingUser>(onboardingQueryKey, user);
    },
  });
}

export function useSaveLifestyle(): UseMutationResult<OnboardingUser, Error, LifestyleInput> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateLifestyle,
    onSuccess: (user) => {
      queryClient.setQueryData<OnboardingUser>(onboardingQueryKey, user);
    },
  });
}

/**
 * Salva a visibilidade e guarda a resposta no cache, só se a sessão ainda for a do início:
 * uma resposta que chega depois de trocar de conta não entra no cache da conta nova.
 */
async function savePhotoVisibility(
  queryClient: QueryClient,
  visibility: PhotoVisibility,
): Promise<OnboardingUser> {
  const generation = getPhotoStoreGeneration();
  const saved = await updatePhotoVisibility(visibility);
  if (generation !== getPhotoStoreGeneration()) throw new SessionChangedError();
  queryClient.setQueryData<OnboardingUser>(onboardingQueryKey, saved);
  return saved;
}

/** Edição por Configurações: salva só a visibilidade, sem concluir o onboarding de novo. */
export function useSavePhotoVisibility(): UseMutationResult<
  OnboardingUser,
  Error,
  PhotoVisibility,
  number
> {
  const queryClient = useQueryClient();

  return useMutation({
    // Em fila: salvar, voltar e escolher o contrário não pode chegar ao servidor fora de ordem.
    scope: { id: 'photo-visibility' },
    mutationFn: (visibility) => savePhotoVisibility(queryClient, visibility),
    onMutate: () => getPhotoStoreGeneration(),
    // Aqui, e não na tela: quem sai antes da resposta precisa saber que a escolha não foi salva.
    onError: (error, _visibility, generation) => {
      if (generation === getPhotoStoreGeneration()) showOnboardingError(error);
    },
    // Cobre o que `completeStep` não cobre: voltar antes de o salvamento terminar, e uma falha
    // em que o servidor pode ter salvado sem a resposta chegar.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  });
}

/**
 * Fim da etapa 5: salva a visibilidade e conclui o onboarding, nessa ordem. As duas chamadas
 * podem ser repetidas sem efeito extra, então uma nova tentativa refaz as duas.
 * Se a conclusão falhar, a escolha já salva entra no cache e a retomada volta para a etapa 5.
 */
export function useFinishOnboarding(): UseMutationResult<
  OnboardingUser,
  Error,
  PhotoVisibility,
  number
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (visibility) => {
      // Trocar de conta no meio interrompe aqui, antes da conclusão.
      await savePhotoVisibility(queryClient, visibility);
      return completeOnboarding();
    },
    // Guarda a sessão do início: uma resposta que chega depois de trocar de conta não entra no cache.
    onMutate: () => getPhotoStoreGeneration(),
    onSuccess: (user, _visibility, generation) => {
      if (generation !== getPhotoStoreGeneration()) return;
      queryClient.setQueryData<OnboardingUser>(onboardingQueryKey, user);
    },
  });
}
