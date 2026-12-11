import type { Href } from 'expo-router';

import { CONTRACT_READY } from '@/lib/api/pending-contract';

import type { OnboardingUser } from '@/features/onboarding/onboarding-service';

export const PROFILE_HREF = '/onboarding/profile' as const satisfies Href;
export const PREFERENCES_HREF = '/onboarding/preferences' as const satisfies Href;
export const LIFESTYLE_HREF = '/onboarding/lifestyle' as const satisfies Href;
export const PHOTOS_HREF = '/onboarding/photos' as const satisfies Href;
export const VISIBILITY_HREF = '/onboarding/visibility' as const satisfies Href;
export const STORY_HREF = '/onboarding/story' as const satisfies Href;
export const STORY_DONE_HREF = '/onboarding/story/done' as const satisfies Href;

/**
 * Ordem do onboarding. A barra de progresso e o "1 de 5" saem daqui: para incluir
 * uma etapa, crie a rota e acrescente-a nesta lista.
 */
export const ONBOARDING_STEPS = [
  { id: 'profile', href: PROFILE_HREF },
  { id: 'preferences', href: PREFERENCES_HREF },
  { id: 'lifestyle', href: LIFESTYLE_HREF },
  { id: 'photos', href: PHOTOS_HREF },
  { id: 'visibility', href: VISIBILITY_HREF },
] as const satisfies readonly { id: string; href: Href }[];

export type OnboardingStepId = (typeof ONBOARDING_STEPS)[number]['id'];

export function stepPosition(id: OnboardingStepId) {
  const index = ONBOARDING_STEPS.findIndex((step) => step.id === id);
  return {
    current: index + 1,
    total: ONBOARDING_STEPS.length,
    next: ONBOARDING_STEPS[index + 1],
    previous: ONBOARDING_STEPS[index - 1],
  };
}

export function nextOnboardingHref(user: OnboardingUser) {
  const { preferences } = user;
  const profileIncomplete =
    !user.nickname?.trim() ||
    !user.birth_date?.trim() ||
    !user.gender_identity?.trim() ||
    !user.city?.trim();

  // O interesse da etapa 1 só é persistido ao salvar as preferências na etapa 2.
  if (profileIncomplete || preferences.relationship_intention === null) return PROFILE_HREF;

  if (!user.lifestyle_completed && !user.onboarding_completed) return LIFESTYLE_HREF;

  if (user.photo_visibility === null && CONTRACT_READY.photoVisibility) return PHOTOS_HREF;

  return user.story_completed ? '/home' : STORY_HREF;
}
