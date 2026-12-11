import { useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import {
  ChipGroup,
  DateField,
  MAX_FONT_SCALE,
  Notice,
  showToast,
  sizes,
  spacing,
  TextButton,
  TextField,
  type TextFieldRef,
} from '@/design-system';
import { getCurrentLocation, type CurrentLocationResult } from '@/lib/location';

import { OnboardingDataGate } from './components/onboarding-data-gate';
import { OnboardingStep } from './components/onboarding-step';
import { apiFieldErrors, showOnboardingError } from './onboarding-errors';
import {
  formatAge,
  GENDER_OPTIONS,
  INTEREST_OPTIONS,
  interestToTargetGenders,
  isBrazilianState,
  maximumBirthDate,
  minimumBirthDate,
  stateFromRegion,
  targetGendersToInterest,
  type BrazilianState,
  type Interest,
} from './onboarding-options';
import type { GenderIdentity, OnboardingUser } from './onboarding-service';
import { PREFERENCES_HREF } from './steps';
import { useCompleteOnboardingStep, useSaveProfile } from './use-onboarding';

const TITLE = 'Seus dados';
const SUBTITLE = 'Isso ajuda a gente a te mostrar pessoas compatíveis.';

type Coordinates = { latitude: number; longitude: number };
type ProfileFields = {
  name: string;
  birthDate: string | null;
  city: string;
  state: BrazilianState | null;
  gender: GenderIdentity | null;
  interest: Interest | null;
  coordinates: Coordinates | null;
};
type Errors = Partial<Record<Exclude<keyof ProfileFields, 'coordinates' | 'state'>, string>>;

const PROFILE_API_FIELDS = {
  nickname: 'name',
  birth_date: 'birthDate',
  gender_identity: 'gender',
  city: 'city',
  target_genders: 'interest',
} as const satisfies Record<string, keyof Errors>;

function isValidBirthDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (value < minimumBirthDate() || value > maximumBirthDate()) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function ProfileStepScreen() {
  return (
    <OnboardingDataGate step="profile" title={TITLE} subtitle={SUBTITLE}>
      {(user) => <ProfileForm user={user} />}
    </OnboardingDataGate>
  );
}

function ProfileForm({ user }: { user: OnboardingUser }) {
  const saveProfile = useSaveProfile();
  const completeStep = useCompleteOnboardingStep(PREFERENCES_HREF);
  const submitting = useRef(false);
  const cityRef = useRef<TextFieldRef>(null);
  const { fontScale } = useWindowDimensions();
  const scale = Math.min(fontScale, MAX_FONT_SCALE);
  // Idade cabe "31 anos" e o chevron sem corte; a cidade fica com o resto da linha e as duas quebram juntas com fonte ampliada.
  const fieldLayout = { flexBasis: (sizes.fieldMinWidth - spacing.sm) * scale };
  const cityFieldLayout = { flexBasis: (sizes.fieldMinWidth + spacing.xl) * scale };
  const [fields, setFields] = useState<ProfileFields>(() => ({
    name: user.nickname ?? '',
    birthDate: user.birth_date,
    city: user.city ?? '',
    state: user.state !== null && isBrazilianState(user.state) ? user.state : null,
    gender: user.gender_identity,
    interest: targetGendersToInterest(user.preferences.target_genders),
    coordinates:
      user.latitude !== null && user.longitude !== null
        ? { latitude: user.latitude, longitude: user.longitude }
        : null,
  }));
  const [errors, setErrors] = useState<Errors>({});
  const [locating, setLocating] = useState(false);
  const [locationBlocked, setLocationBlocked] = useState(false);
  const locationAsked = useRef(false);
  const { name, birthDate, city, state, gender, interest } = fields;

  function changeField<K extends Exclude<keyof ProfileFields, 'coordinates' | 'state'>>(
    key: K,
    value: ProfileFields[K],
  ) {
    setFields((current) => ({
      ...current,
      [key]: value,
      ...(key === 'city' ? { coordinates: null, state: null } : {}),
    }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function locate(suggestCity = true): Promise<CurrentLocationResult> {
    locationAsked.current = true;
    setLocating(true);
    try {
      const result = await getCurrentLocation(
        suggestCity ? undefined : { reverseGeocode: false, timeoutMs: 8_000 },
      );
      setLocationBlocked(result.status === 'blocked');
      if (result.status === 'granted') {
        setFields((current) => {
          const typedCity = current.city.trim();
          const city = typedCity ? current.city : (result.city ?? current.city);
          // A UF só acompanha a cidade da localização: cidade digitada à mão não ganha UF de outro lugar.
          const sameCity =
            !!result.city &&
            city.trim().toLocaleLowerCase('pt-BR') ===
              result.city.trim().toLocaleLowerCase('pt-BR');
          return {
            ...current,
            coordinates: { latitude: result.latitude, longitude: result.longitude },
            city,
            state: sameCity ? stateFromRegion(result.region) : current.state,
          };
        });
        if (result.city) setErrors((current) => ({ ...current, city: undefined }));
      } else if (suggestCity && result.status !== 'blocked') {
        showToast({
          tone: 'error',
          title: 'Não foi possível usar sua localização. Você pode digitar sua cidade.',
        });
      }
      return result;
    } finally {
      setLocating(false);
    }
  }

  async function openLocationSettings() {
    try {
      await Linking.openSettings();
    } catch {
      showToast({
        tone: 'error',
        title: 'Abra as configurações do aparelho para permitir a localização.',
      });
    }
  }

  async function submit() {
    if (submitting.current || locating || saveProfile.isPending) return;
    const next: Errors = {};
    const nickname = name.trim();
    const trimmedCity = city.trim();
    if (!nickname) next.name = 'Diga como você quer ser chamado.';
    else if (nickname.length < 2 || nickname.length > 100) {
      next.name = 'Use de 2 a 100 caracteres.';
    }
    if (!isValidBirthDate(birthDate)) {
      next.birthDate = 'Informe uma data válida. Você precisa ter 18 anos ou mais.';
    }
    if (!trimmedCity) next.city = 'Informe sua cidade.';
    else if (trimmedCity.length < 2 || trimmedCity.length > 100) {
      next.city = 'Use de 2 a 100 caracteres.';
    }
    if (!gender) next.gender = 'Escolha uma opção.';
    if (!interest) next.interest = 'Escolha uma opção.';
    setErrors(next);
    if (Object.keys(next).length > 0 || !birthDate || !gender || !interest) return;

    submitting.current = true;
    let position = fields.coordinates;
    let resolvedState = state;
    if (!position && !locationAsked.current) {
      const result = await locate(false);
      if (result.status === 'granted') {
        position = { latitude: result.latitude, longitude: result.longitude };
        if (result.region) resolvedState = stateFromRegion(result.region);
      }
    }

    saveProfile.mutate(
      {
        nickname,
        birth_date: birthDate,
        gender_identity: gender,
        city: trimmedCity,
        ...(resolvedState ? { state: resolvedState } : {}),
        // O PUT sem coordenadas apaga as salvas no servidor. Por isso sempre mandamos o par:
        // as já salvas (cidade intacta), as lidas agora, ou null quando a cidade mudou à mão.
        latitude: position?.latitude ?? null,
        longitude: position?.longitude ?? null,
        target_genders: interestToTargetGenders(interest),
      },
      {
        onSuccess: completeStep,
        onError: (error) => {
          const fieldErrors = apiFieldErrors(error);
          const next: Errors = {};
          for (const [apiField, formField] of Object.entries(PROFILE_API_FIELDS)) {
            if (fieldErrors[apiField]) next[formField] = fieldErrors[apiField];
          }
          if (Object.keys(next).length > 0) setErrors(next);
          showOnboardingError(error);
        },
        onSettled: () => {
          submitting.current = false;
        },
      },
    );
  }

  return (
    <OnboardingStep
      step="profile"
      title={TITLE}
      subtitle={SUBTITLE}
      onContinue={() => void submit()}
      loading={locating || saveProfile.isPending}
    >
      <TextField
        label="Nome"
        placeholder="Como você quer ser chamado"
        value={name}
        onChangeText={(value) => changeField('name', value)}
        error={errors.name}
        autoCapitalize="words"
        autoComplete="given-name"
        textContentType="givenName"
        keyboardType="default"
        returnKeyType="next"
        onSubmitEditing={() => cityRef.current?.focus()}
      />
      <View style={styles.row}>
        <View style={[styles.field, fieldLayout]}>
          <DateField
            label="Idade"
            placeholder="Idade"
            trailingIcon="chevron"
            formatValue={formatAge}
            pickerTitle="Data de nascimento"
            value={birthDate}
            onChange={(value) => changeField('birthDate', value)}
            minimumDate={minimumBirthDate()}
            maximumDate={maximumBirthDate()}
            error={errors.birthDate}
          />
        </View>
        <View style={[styles.field, cityFieldLayout]}>
          <TextField
            ref={cityRef}
            label="Cidade"
            placeholder="Sua cidade"
            icon="location-outline"
            iconAction={{
              accessibilityLabel: 'Usar minha localização para preencher a cidade',
              onPress: () => void locate(),
              busy: locating,
              disabled: saveProfile.isPending,
            }}
            value={city}
            onChangeText={(value) => changeField('city', value)}
            error={errors.city}
            autoCapitalize="words"
            autoComplete="postal-address-locality"
            textContentType="addressCity"
            keyboardType="default"
            returnKeyType="done"
          />
        </View>
      </View>
      {locationBlocked ? (
        <View>
          <Notice
            icon="location-outline"
            message={
              Platform.OS === 'web'
                ? 'Localização bloqueada. Você pode liberar nas configurações do navegador ou digitar sua cidade.'
                : 'Localização bloqueada. Você pode liberar nas configurações ou digitar sua cidade.'
            }
          />
          {Platform.OS !== 'web' ? (
            <TextButton label="Abrir configurações" onPress={() => void openLocationSettings()} />
          ) : null}
        </View>
      ) : null}
      <ChipGroup
        label="Gênero"
        options={GENDER_OPTIONS}
        value={gender}
        onChange={(value) => changeField('gender', value)}
        error={errors.gender}
      />
      <ChipGroup
        label="Por quem você se interessa"
        options={INTEREST_OPTIONS}
        value={interest}
        onChange={(value) => changeField('interest', value)}
        error={errors.interest}
      />
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: { flexGrow: 1, flexShrink: 1 },
});
