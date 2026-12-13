import { api } from '@/lib/api/client';
import type { PhotoVisibility } from '@/lib/photos';
import { cepDigits } from '@/lib/viacep';

// Contrato da OpenAPI do prosa-api em main, commit 8c59f0b (2026-12-12).
// `prefer_not_to_say` vale só para a identidade; nunca para os gêneros buscados.
export type GenderIdentity = 'woman' | 'man' | 'non_binary' | 'prefer_not_to_say';
export type TargetGender = Exclude<GenderIdentity, 'prefer_not_to_say'>;
export type { PhotoVisibility };
export type RelationshipIntention = 'serious_relationship' | 'casual' | 'open_to_exploring';
export type ChildSituation =
  'has_children' | 'wants_children' | 'does_not_want_children' | 'open_to_children';
export type LifestyleFrequency = 'never' | 'social' | 'frequent';
export type MatchImportance = 'low' | 'medium' | 'high';

export type OnboardingPreferences = {
  target_genders: TargetGender[] | null;
  relationship_intention: RelationshipIntention | null;
  target_child_situation: ChildSituation | null;
  minimum_age: number | null;
  maximum_age: number | null;
  maximum_distance_km: number | null;
  alcohol_frequency: LifestyleFrequency | null;
  smoking_frequency: LifestyleFrequency | null;
  religion: { id: number; name: string } | null;
  religion_importance: MatchImportance | null;
};

export type OnboardingUser = {
  id: number;
  nickname: string | null;
  birth_date: string | null;
  gender_identity: GenderIdentity | null;
  postal_code: string | null;
  street: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
  onboarding_completed: boolean;
  photo_visibility: PhotoVisibility | null;
  lifestyle_completed: boolean;
  story_completed: boolean;
  story_completed_at: string | null;
  preferences: OnboardingPreferences;
};

type AddressKey = 'postal_code' | 'street' | 'neighborhood' | 'city' | 'state';

/**
 * A API devolve `preferences: null` enquanto a pessoa não salvou nenhuma preferência.
 * Versões anteriores podem omitir endereço, visibilidade e a conclusão das etapas.
 */
type OnboardingResponse = {
  user: Omit<
    OnboardingUser,
    | 'preferences'
    | AddressKey
    | 'onboarding_completed'
    | 'photo_visibility'
    | 'lifestyle_completed'
    | 'story_completed'
    | 'story_completed_at'
  > & {
    preferences: OnboardingPreferences | null;
    postal_code?: string | null;
    street?: string | null;
    neighborhood?: string | null;
    city?: string | null;
    state?: string | null;
    onboarding_completed?: boolean;
    photo_visibility?: PhotoVisibility | null;
    lifestyle_completed?: boolean;
    story_completed?: boolean;
    story_completed_at?: string | null;
  };
};

const EMPTY_PREFERENCES: OnboardingPreferences = {
  target_genders: null,
  relationship_intention: null,
  target_child_situation: null,
  minimum_age: null,
  maximum_age: null,
  maximum_distance_km: null,
  alcohol_frequency: null,
  smoking_frequency: null,
  religion: null,
  religion_importance: null,
};

export type ProfileInput = {
  nickname: string;
  birth_date: string;
  gender_identity: GenderIdentity;
  postal_code: string;
  street: string;
  neighborhood?: string | null;
  city: string;
  state: string;
  latitude?: number | null;
  longitude?: number | null;
};

export type PreferencesInput = {
  minimum_age: number;
  maximum_age: number;
  maximum_distance_km: number;
  target_genders: TargetGender[];
  relationship_intention: RelationshipIntention;
  target_child_situation: ChildSituation;
};

export type LifestyleInput = {
  alcohol_frequency?: LifestyleFrequency | null;
  smoking_frequency?: LifestyleFrequency | null;
  religion_id?: number | null;
  religion_importance?: MatchImportance | null;
};

async function request(
  path: string,
  options: { method?: 'PUT' | 'POST'; body?: unknown; signal?: AbortSignal } = {},
): Promise<OnboardingUser> {
  const { user } = await api<OnboardingResponse>(`/v1/me/onboarding${path}`, options);
  return {
    ...user,
    preferences: user.preferences ?? EMPTY_PREFERENCES,
    postal_code: user.postal_code ?? null,
    street: user.street ?? null,
    neighborhood: user.neighborhood ?? null,
    city: user.city ?? null,
    state: user.state ?? null,
    onboarding_completed: user.onboarding_completed ?? false,
    photo_visibility: user.photo_visibility ?? null,
    lifestyle_completed: user.lifestyle_completed ?? false,
    story_completed: user.story_completed ?? false,
    story_completed_at: user.story_completed_at ?? null,
  };
}

export function fetchOnboarding(signal?: AbortSignal): Promise<OnboardingUser> {
  return request('', { signal });
}

export function completeStory(): Promise<OnboardingUser> {
  return request('/story/complete', { method: 'POST' });
}

export function updateProfile(input: ProfileInput): Promise<OnboardingUser> {
  const { postal_code, neighborhood, latitude, longitude, ...profile } = input;
  const body = {
    ...profile,
    postal_code: cepDigits(postal_code),
    neighborhood: neighborhood?.trim() || null,
    ...(latitude !== undefined ? { latitude } : {}),
    ...(longitude !== undefined ? { longitude } : {}),
  };
  return request('/profile', { method: 'PUT', body });
}

export function updatePreferences(input: PreferencesInput): Promise<OnboardingUser> {
  return request('/preferences', { method: 'PUT', body: input });
}

export function updateLifestyle(input: LifestyleInput): Promise<OnboardingUser> {
  return request('/lifestyle', { method: 'PUT', body: input });
}

/** Salva a escolha da etapa 5. Não conclui o onboarding: isso é `completeOnboarding`. */
export function updatePhotoVisibility(visibility: PhotoVisibility): Promise<OnboardingUser> {
  return request('/visibility', { method: 'PUT', body: { photo_visibility: visibility } });
}

/**
 * Conclui o onboarding. O servidor confere perfil, preferências, estilo de vida e visibilidade
 * salvos (422 por campo se faltar algo), aceita zero fotos e pode ser repetido.
 */
export function completeOnboarding(): Promise<OnboardingUser> {
  return request('/complete', { method: 'POST' });
}
