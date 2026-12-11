import type { ChipOption, SelectOption } from '@/design-system';
import { CONTRACT_READY } from '@/lib/api/pending-contract';

import type {
  ChildSituation,
  GenderIdentity,
  LifestyleFrequency,
  MatchImportance,
  RelationshipIntention,
  TargetGender,
} from '@/features/onboarding/onboarding-service';

export const GENDER_OPTIONS = [
  { value: 'man', label: 'Homem' },
  { value: 'woman', label: 'Mulher' },
  { value: 'non_binary', label: 'Não-binário' },
  ...(CONTRACT_READY.genderPreferNotToSay
    ? [{ value: 'prefer_not_to_say', label: 'Prefiro não dizer' } as const]
    : []),
] as const satisfies readonly ChipOption<GenderIdentity>[];

export type Interest = 'men' | 'women' | 'everyone';

export const INTEREST_OPTIONS = [
  { value: 'men', label: 'Homens' },
  { value: 'women', label: 'Mulheres' },
  { value: 'everyone', label: 'Todos' },
] as const satisfies readonly ChipOption<Interest>[];

export function interestToTargetGenders(interest: Interest): TargetGender[] {
  if (interest === 'men') return ['man'];
  if (interest === 'women') return ['woman'];
  return ['woman', 'man', 'non_binary'];
}

export function targetGendersToInterest(genders: readonly TargetGender[] | null): Interest | null {
  if (!genders?.length) return null;
  if (genders.length === 1 && genders[0] === 'man') return 'men';
  if (genders.length === 1 && genders[0] === 'woman') return 'women';
  // O controle mostra "Todos" para as demais combinações; o formulário preserva
  // a seleção original da API até a pessoa alterar este controle.
  return 'everyone';
}

export const RELATIONSHIP_INTENTION_OPTIONS = [
  { value: 'serious_relationship', label: 'Relacionamento sério' },
  { value: 'casual', label: 'Ver no que dá' },
  { value: 'open_to_exploring', label: 'Ainda não sei' },
] as const satisfies readonly ChipOption<RelationshipIntention>[];

export const CHILD_SITUATION_OPTIONS = [
  { value: 'has_children', label: 'Tenho' },
  { value: 'wants_children', label: 'Quero ter' },
  { value: 'does_not_want_children', label: 'Não quero' },
  { value: 'open_to_children', label: 'Em aberto' },
] as const satisfies readonly ChipOption<ChildSituation>[];

export const FREQUENCY_OPTIONS = [
  { value: 'never', label: 'Nunca' },
  { value: 'social', label: 'Socialmente' },
  { value: 'frequent', label: 'Com frequência' },
] as const satisfies readonly ChipOption<LifestyleFrequency>[];

export const IMPORTANCE_OPTIONS = [
  { value: 'low', label: 'Pouco' },
  { value: 'medium', label: 'Médio' },
  { value: 'high', label: 'Muito' },
] as const satisfies readonly ChipOption<MatchImportance>[];

// Reserva visual durante o carregamento ou falha do GET público /v1/religions.
// Os IDs abaixo não são estáveis: só envie IDs resolvidos pelo catálogo carregado.
export const RELIGION_OPTIONS = [
  { value: 1, label: 'Católica' },
  { value: 2, label: 'Evangélica' },
  { value: 3, label: 'Espírita' },
  { value: 4, label: 'Judaica' },
  { value: 5, label: 'Islâmica' },
  { value: 6, label: 'Budista' },
  { value: 7, label: 'Hinduísta' },
  { value: 8, label: 'Umbanda' },
  { value: 9, label: 'Candomblé' },
  { value: 10, label: 'Sem religião' },
  { value: 11, label: 'Outra' },
] as const satisfies readonly SelectOption<number>[];

// As 27 UFs, em ordem alfabética do nome. O valor é a sigla usada pelo ViaCEP e pela API (ADR 0013).
export const STATE_OPTIONS = [
  { value: 'AC', label: 'Acre' },
  { value: 'AL', label: 'Alagoas' },
  { value: 'AP', label: 'Amapá' },
  { value: 'AM', label: 'Amazonas' },
  { value: 'BA', label: 'Bahia' },
  { value: 'CE', label: 'Ceará' },
  { value: 'DF', label: 'Distrito Federal' },
  { value: 'ES', label: 'Espírito Santo' },
  { value: 'GO', label: 'Goiás' },
  { value: 'MA', label: 'Maranhão' },
  { value: 'MT', label: 'Mato Grosso' },
  { value: 'MS', label: 'Mato Grosso do Sul' },
  { value: 'MG', label: 'Minas Gerais' },
  { value: 'PA', label: 'Pará' },
  { value: 'PB', label: 'Paraíba' },
  { value: 'PR', label: 'Paraná' },
  { value: 'PE', label: 'Pernambuco' },
  { value: 'PI', label: 'Piauí' },
  { value: 'RJ', label: 'Rio de Janeiro' },
  { value: 'RN', label: 'Rio Grande do Norte' },
  { value: 'RS', label: 'Rio Grande do Sul' },
  { value: 'RO', label: 'Rondônia' },
  { value: 'RR', label: 'Roraima' },
  { value: 'SC', label: 'Santa Catarina' },
  { value: 'SP', label: 'São Paulo' },
  { value: 'SE', label: 'Sergipe' },
  { value: 'TO', label: 'Tocantins' },
] as const satisfies readonly SelectOption<string>[];

export type BrazilianState = (typeof STATE_OPTIONS)[number]['value'];

export function isBrazilianState(value: string): value is BrazilianState {
  return STATE_OPTIONS.some((option) => option.value === value);
}

export function stateFromRegion(region: string | null): BrazilianState | null {
  if (!region) return null;
  const normalize = (value: string) =>
    value
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const normalized = normalize(region);
  return (
    STATE_OPTIONS.find(
      (option) => normalize(option.value) === normalized || normalize(option.label) === normalized,
    )?.value ?? null
  );
}

/** Idade completa pela data local, sem interpretar YYYY-MM-DD como UTC. */
export function ageFromBirthDate(birthDate: string, today = new Date()): number {
  const [year, month, day] = birthDate.split('-').map(Number);
  const beforeBirthday =
    today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day);
  return today.getFullYear() - year - Number(beforeBirthday);
}

export function formatAge(birthDate: string): string {
  return `${ageFromBirthDate(birthDate)} anos`;
}

export const MIN_AGE = 18;
export const MAX_SLIDER_AGE = 50;
export const MAX_API_AGE = 100;
export type AgeRange = readonly [number, number];
export const DEFAULT_AGE_RANGE = [25, 35] as const satisfies AgeRange;
export const MIN_DISTANCE_KM = 1;
export const MAX_DISTANCE_KM = 100;
export const DEFAULT_DISTANCE_KM = 30;

export function ageRangeToApi([minimum, maximum]: AgeRange): {
  minimum_age: number;
  maximum_age: number;
} {
  return {
    minimum_age: minimum,
    maximum_age: maximum >= MAX_SLIDER_AGE ? MAX_API_AGE : maximum,
  };
}

export function ageRangeFromApi(minimum: number | null, maximum: number | null): AgeRange {
  return [
    Math.min(minimum ?? DEFAULT_AGE_RANGE[0], MAX_SLIDER_AGE),
    Math.min(maximum ?? DEFAULT_AGE_RANGE[1], MAX_SLIDER_AGE),
  ];
}

function birthDateYearsAgo(today: Date, years: number): string {
  const year = today.getFullYear() - years;
  const month = today.getMonth();
  // Mantém 29/02 no último dia de fevereiro quando o ano de destino não é bissexto.
  const day = Math.min(today.getDate(), new Date(year, month + 1, 0).getDate());
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Limite inferior do seletor de nascimento: 100 anos antes da data local. */
export function minimumBirthDate(today: Date = new Date()): string {
  return birthDateYearsAgo(today, MAX_API_AGE);
}

/** Data de nascimento mais recente para quem já completou 18 anos, sem conversão UTC. */
export function maximumBirthDate(today: Date = new Date()): string {
  return birthDateYearsAgo(today, MIN_AGE);
}
