import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { router, useIsFocused, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { getPhotoStoreGeneration } from '@/lib/photos';
import { SessionChangedError, UserFacingError } from '@/lib/photos/types';
import { paramString } from '@/lib/route-params';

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

/** Modo de edição das etapas, aberto pelo Meu perfil com `edit=1`. */
export function useIsEditingOnboarding(): boolean {
  const { edit } = useLocalSearchParams<{ edit?: string | string[] }>();
  return paramString(edit) === '1';
}

export function useOnboarding(): UseQueryResult<OnboardingUser> {
  return useQuery({
    queryKey: onboardingQueryKey,
    queryFn: ({ signal }) => fetchOnboarding(signal),
    // Preserva o interesse em memória entre as etapas, até salvar as preferências.
    staleTime: Infinity,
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
      // A sessão do início vale para as duas chamadas: trocar de conta no meio interrompe.
      const generation = getPhotoStoreGeneration();
      const saved = await updatePhotoVisibility(visibility);
      if (generation !== getPhotoStoreGeneration()) throw new SessionChangedError();
      queryClient.setQueryData<OnboardingUser>(onboardingQueryKey, saved);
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
