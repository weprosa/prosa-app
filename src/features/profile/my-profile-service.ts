import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';

import { api } from '@/lib/api/client';
import { queryClient } from '@/lib/query-client';
import { clearSession } from '@/lib/session';
import { resetPhotoStore } from '@/lib/photos';
import { basicsFromPreferences, resetSocialStore, type BasicPreferences } from '@/lib/social';

type MyProfileResponse = {
  user: {
    nickname: string | null;
    birth_date: string | null;
    city?: string | null;
    preferences: BasicPreferences | null;
  };
};

function ageFromBirthDate(birthDate: string | null): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [year, month, day] = birthDate.split('-').map(Number);
  const birthday = new Date(year, month - 1, day);
  if (
    birthday.getFullYear() !== year ||
    birthday.getMonth() !== month - 1 ||
    birthday.getDate() !== day
  )
    return null;
  const now = new Date();
  const beforeBirthday =
    now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day);
  const age = now.getFullYear() - year - Number(beforeBirthday);
  return age >= 0 ? age : null;
}

export async function fetchMyProfile(signal?: AbortSignal) {
  const { user } = await api<MyProfileResponse>('/v1/me/onboarding', { signal });
  return {
    nickname: user.nickname?.trim() || 'Você',
    age: ageFromBirthDate(user.birth_date),
    city: user.city?.trim() || null,
    basics: basicsFromPreferences(user.preferences),
  };
}

export function useMyProfile(enabled = true) {
  return useQuery({
    queryKey: ['me', 'profile'],
    queryFn: ({ signal }) => fetchMyProfile(signal),
    enabled,
    // Voltar da edição deve mostrar os dados que acabaram de ser salvos.
    staleTime: 0,
  });
}

export async function logout(): Promise<void> {
  try {
    await api('/v1/auth/logout', { method: 'POST' });
  } catch {
    // Mesmo sem rede, a pessoa consegue encerrar a sessão neste aparelho.
  }
  await clearSession();
  resetSocialStore();
  resetPhotoStore();
  queryClient.clear();
  router.replace('/');
}
