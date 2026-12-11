import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ChoiceCard, colors, MAX_FONT_SCALE, Notice, sizes, spacing, Text } from '@/design-system';
import { OnboardingDataGate } from '@/features/onboarding/components/onboarding-data-gate';
import { OnboardingStep } from '@/features/onboarding/components/onboarding-step';
import { ProfilePreviewCard } from '@/features/onboarding/components/profile-preview-card';
import { showOnboardingError } from '@/features/onboarding/onboarding-errors';
import type { OnboardingUser } from '@/features/onboarding/onboarding-service';
import { STORY_HREF } from '@/features/onboarding/steps';
import {
  useCompleteOnboardingStep,
  useSavePhotoVisibility,
} from '@/features/onboarding/use-onboarding';
import { useMyPhotos, type PhotoVisibility } from '@/lib/photos';

const TITLE = 'Como você quer ser conhecido?';
const SUBTITLE = 'Você escolhe o que as pessoas conhecem primeiro sobre você.';

export function VisibilityStepScreen() {
  return (
    <OnboardingDataGate step="visibility" title={TITLE} subtitle={SUBTITLE}>
      {(user) => <VisibilityForm user={user} />}
    </OnboardingDataGate>
  );
}

function VisibilityForm({ user }: { user: OnboardingUser }) {
  const [visibility, setVisibility] = useState<PhotoVisibility | null>(user.photo_visibility);
  const saveVisibility = useSavePhotoVisibility();
  const completeStep = useCompleteOnboardingStep(STORY_HREF);
  const submitting = useRef(false);
  const photos = useMyPhotos();
  const { fontScale } = useWindowDimensions();
  const cardLayout = { flexBasis: sizes.fieldMinWidth * Math.min(fontScale, MAX_FONT_SCALE) };
  const name = user.nickname?.trim() || 'Você';
  const mainPhoto = photos.data?.find((photo) => photo.position === 0);

  function selectVisibility(value: PhotoVisibility) {
    if (!submitting.current) setVisibility(value);
  }

  function submit() {
    if (!visibility || submitting.current || saveVisibility.isPending) return;
    submitting.current = true;
    saveVisibility.mutate(visibility, {
      onSuccess: completeStep,
      onError: showOnboardingError,
      onSettled: () => {
        submitting.current = false;
      },
    });
  }

  return (
    <OnboardingStep
      step="visibility"
      title={TITLE}
      subtitle={SUBTITLE}
      onContinue={submit}
      actionDisabled={visibility === null}
      loading={saveVisibility.isPending}
    >
      <View accessibilityRole="radiogroup" accessibilityLabel={TITLE} style={styles.choices}>
        <ChoiceCard
          title="Mostrar minhas fotos"
          description="Minhas fotos estarão visíveis para quem encontrar meu perfil."
          selected={visibility === 'visible'}
          onPress={() => selectVisibility('visible')}
          style={[styles.choice, cardLayout]}
        >
          <ProfilePreviewCard
            name={name}
            birthDate={user.birth_date}
            city={user.city}
            uri={mainPhoto?.uri}
          />
        </ChoiceCard>
        <ChoiceCard
          title="Manter minhas fotos privadas"
          description="Prefiro compartilhar minhas fotos quando me sentir confortável."
          selected={visibility === 'private'}
          onPress={() => selectVisibility('private')}
          style={[styles.choice, cardLayout]}
        >
          <ProfilePreviewCard
            name={name}
            birthDate={user.birth_date}
            city={user.city}
            privatePhotos
          />
        </ChoiceCard>
      </View>
      <Notice
        icon="lock-closed-outline"
        message="Se escolher manter suas fotos privadas, elas continuarão ocultas mesmo depois de um match. Você poderá compartilhá-las voluntariamente durante uma conversa."
      />
      <View style={styles.settings}>
        <Ionicons
          name="settings-outline"
          size={sizes.iconSmall}
          color={colors.textSecondary}
          accessible={false}
          importantForAccessibility="no"
        />
        <Text variant="bodySmall" color="textSecondary" style={styles.settingsText}>
          Você pode mudar isso depois em Configurações.
        </Text>
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: { flex: 1 },
  settings: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  settingsText: { flex: 1 },
});
