import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChipGroup, SelectField, showToast, spacing } from '@/design-system';
import { OnboardingDataGate } from '@/features/onboarding/components/onboarding-data-gate';
import { OnboardingStep } from '@/features/onboarding/components/onboarding-step';
import { showOnboardingError } from '@/features/onboarding/onboarding-errors';
import {
  FREQUENCY_OPTIONS,
  IMPORTANCE_OPTIONS,
  RELIGION_OPTIONS,
} from '@/features/onboarding/onboarding-options';
import type {
  LifestyleFrequency,
  MatchImportance,
  OnboardingPreferences,
} from '@/features/onboarding/onboarding-service';
import { useReligions } from '@/features/onboarding/religions';
import { PHOTOS_HREF } from '@/features/onboarding/steps';
import { useCompleteOnboardingStep, useSaveLifestyle } from '@/features/onboarding/use-onboarding';

const TITLE = 'Mais um pouco sobre você';
const SUBTITLE = 'Esses campos são opcionais, mas ajudam no match.';

export function LifestyleStepScreen() {
  return (
    <OnboardingDataGate step="lifestyle" title={TITLE} subtitle={SUBTITLE}>
      {(user) => <LifestyleForm preferences={user.preferences} />}
    </OnboardingDataGate>
  );
}

function LifestyleForm({ preferences }: { preferences: OnboardingPreferences }) {
  const [alcoholFrequency, setAlcoholFrequency] = useState<LifestyleFrequency | null>(
    preferences.alcohol_frequency,
  );
  const [smokingFrequency, setSmokingFrequency] = useState<LifestyleFrequency | null>(
    preferences.smoking_frequency,
  );
  // O nome mantém a seleção da reserva visual quando o catálogo chega com outros IDs.
  const [religionName, setReligionName] = useState<string | null>(
    preferences.religion?.name ?? null,
  );
  const [religionImportance, setReligionImportance] = useState<MatchImportance | null>(
    preferences.religion_importance,
  );
  const saveLifestyle = useSaveLifestyle();
  const { completeStep, navigating } = useCompleteOnboardingStep(PHOTOS_HREF);
  const submitting = useRef(false);
  const religions = useReligions();
  const [resolvingReligion, setResolvingReligion] = useState(false);
  const religionOptions = religions.data
    ? religions.data.map(({ name }) => ({ value: name, label: name }))
    : RELIGION_OPTIONS.map(({ label }) => ({ value: label, label }));

  async function submit() {
    if (submitting.current || saveLifestyle.isPending || navigating) return;
    submitting.current = true;
    let religionId: number | null = null;
    if (religionName !== null) {
      // Sem catálogo (a lista exibida é a reserva local), busca de novo uma vez: só um ID
      // confirmado pelo servidor é enviado.
      setResolvingReligion(true);
      const catalog = religions.data ?? (await religions.refetch()).data;
      setResolvingReligion(false);
      const religion = catalog?.find(({ name }) => name === religionName);
      if (!religion) {
        submitting.current = false;
        showToast(
          catalog
            ? {
                tone: 'error',
                title: 'Essa religião não está disponível.',
                message: 'Escolha outra opção ou “Prefiro não informar” para seguir.',
              }
            : {
                tone: 'error',
                title: 'Não conseguimos salvar sua religião agora.',
                message:
                  'Confira sua internet e toque em Continuar de novo, ou escolha “Prefiro não informar” para seguir. Dá para mudar depois no seu perfil.',
              },
        );
        return;
      }
      religionId = religion.id;
    }
    saveLifestyle.mutate(
      {
        // A atualização é parcial: null explícito limpa o campo no servidor.
        alcohol_frequency: alcoholFrequency,
        smoking_frequency: smokingFrequency,
        religion_id: religionId,
        religion_importance: religionImportance,
      },
      {
        onSuccess: completeStep,
        onError: showOnboardingError,
        onSettled: () => {
          submitting.current = false;
        },
      },
    );
  }

  return (
    <OnboardingStep
      step="lifestyle"
      title={TITLE}
      subtitle={SUBTITLE}
      onContinue={() => void submit()}
      loading={resolvingReligion || saveLifestyle.isPending || navigating}
    >
      <View style={styles.fields}>
        <ChipGroup
          allowDeselect
          label="Bebida"
          options={FREQUENCY_OPTIONS}
          value={alcoholFrequency}
          onChange={setAlcoholFrequency}
        />
        <ChipGroup
          allowDeselect
          label="Cigarro"
          options={FREQUENCY_OPTIONS}
          value={smokingFrequency}
          onChange={setSmokingFrequency}
        />
        <SelectField
          clearLabel="Prefiro não informar"
          label="Religião (opcional)"
          placeholder="Selecione"
          options={religionOptions}
          value={religionName}
          onChange={setReligionName}
        />
        <ChipGroup
          allowDeselect
          label="Quanto isso importa pra você?"
          options={IMPORTANCE_OPTIONS}
          value={religionImportance}
          onChange={setReligionImportance}
        />
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.lg },
});
