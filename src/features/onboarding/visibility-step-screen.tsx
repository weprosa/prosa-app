import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ChoiceCard, colors, MAX_FONT_SCALE, Notice, sizes, spacing, Text } from '@/design-system';
import { OnboardingDataGate } from '@/features/onboarding/components/onboarding-data-gate';
import { OnboardingStep } from '@/features/onboarding/components/onboarding-step';
import { ProfilePreviewCard } from '@/features/onboarding/components/profile-preview-card';
import { showOnboardingError } from '@/features/onboarding/onboarding-errors';
import type { OnboardingUser } from '@/features/onboarding/onboarding-service';
import { nextOnboardingHref, STORY_HREF, VISIBILITY_HREF } from '@/features/onboarding/steps';
import {
  useCompleteOnboardingStep,
  useFinishOnboarding,
  useIsEditingOnboarding,
  useOnboarding,
  useSavePhotoVisibility,
} from '@/features/onboarding/use-onboarding';
import { ApiError } from '@/lib/api/client';
import { useMyPhotos, useReloadExpiredPhotos, type PhotoVisibility } from '@/lib/photos';

const TITLE = 'Como você quer ser conhecido?';
const SUBTITLE = 'Você escolhe o que as pessoas conhecem primeiro sobre você.';

/** Em edição, a escolha salva só vale depois de relida do servidor nesta visita. */
type SavedChoice = 'loading' | 'error' | 'confirmed';

export function VisibilityStepScreen() {
  const isEditing = useIsEditingOnboarding();
  // O cache do onboarding não vence sozinho: a escolha pode ter mudado em outro aparelho.
  // Marcar "privadas" com o servidor em "visíveis" enganaria a pessoa.
  const { isFetchedAfterMount, isSuccess } = useOnboarding({ alwaysRefetch: isEditing });
  const savedChoice: SavedChoice = !isFetchedAfterMount
    ? 'loading'
    : isSuccess
      ? 'confirmed'
      : 'error';

  return (
    <OnboardingDataGate step="visibility" title={TITLE} subtitle={SUBTITLE}>
      {(user) => <VisibilityForm user={user} isEditing={isEditing} savedChoice={savedChoice} />}
    </OnboardingDataGate>
  );
}

type VisibilityFormProps = {
  user: OnboardingUser;
  isEditing: boolean;
  savedChoice: SavedChoice;
};

function VisibilityForm({ user, isEditing, savedChoice }: VisibilityFormProps) {
  const [choice, setChoice] = useState<PhotoVisibility | null>(
    isEditing ? null : user.photo_visibility,
  );
  const confirmed = isEditing && savedChoice === 'confirmed';
  const visibility = choice ?? (confirmed ? user.photo_visibility : null);
  const finishOnboarding = useFinishOnboarding();
  const savePhotoVisibility = useSavePhotoVisibility();
  const saveVisibility = isEditing ? savePhotoVisibility : finishOnboarding;
  const onboarding = useOnboarding();
  // Conta antiga que já fez a narrativa e só voltou para escolher a visibilidade segue para o Início.
  const { completeStep, navigating } = useCompleteOnboardingStep(
    user.story_completed ? '/home' : STORY_HREF,
  );
  const submitting = useRef(false);
  const photos = useMyPhotos();
  const reloadPhotos = useReloadExpiredPhotos();
  const { fontScale } = useWindowDimensions();
  const cardLayout = { flexBasis: sizes.fieldMinWidth * Math.min(fontScale, MAX_FONT_SCALE) };
  const name = user.nickname?.trim() || 'Você';
  // A principal é a de menor posição, mesmo que a numeração do servidor não comece em 0.
  const mainPhoto = [...(photos.data ?? [])].sort((a, b) => a.position - b.position)[0];

  function selectVisibility(value: PhotoVisibility) {
    if (submitting.current || saveVisibility.isPending || navigating || value === visibility)
      return;
    setChoice(value);
    // Sem suporte (web, simulador), o háptico só não acontece.
    Haptics.selectionAsync().catch(() => undefined);
  }

  function submit() {
    if (!visibility || submitting.current || saveVisibility.isPending || navigating) return;
    // Nada mudou: volta sem pedido. Depois de uma falha não vale: o servidor pode ter salvado
    // a escolha anterior sem a resposta chegar, e desfazê-la exige um novo envio.
    if (confirmed && saveVisibility.isIdle && visibility === user.photo_visibility) {
      completeStep();
      return;
    }
    submitting.current = true;
    saveVisibility.mutate(visibility, {
      onSuccess: completeStep,
      onError: (error) => {
        // Em edição, o aviso é do próprio salvamento, que continua se a pessoa sair daqui.
        if (isEditing) return;
        showOnboardingError(error);
        if (error instanceof ApiError && error.status === 422) void returnToMissingStep();
      },
      onSettled: () => {
        submitting.current = false;
      },
    });
  }

  // A conclusão recusou por falta de algo salvo antes (ex.: outro aparelho apagou um dado):
  // relê o servidor e leva à etapa que falta. Se o problema for desta etapa, fica aqui.
  async function returnToMissingStep() {
    const { data: fresh } = await onboarding.refetch();
    if (!fresh) return;
    const href = nextOnboardingHref(fresh);
    if (href !== VISIBILITY_HREF) router.navigate(href);
  }

  return (
    <OnboardingStep
      step="visibility"
      title={TITLE}
      subtitle={SUBTITLE}
      onContinue={submit}
      actionDisabled={visibility === null}
      loading={saveVisibility.isPending || navigating}
    >
      {isEditing && savedChoice === 'loading' ? (
        <Text variant="bodySmall" color="textSecondary" accessibilityLiveRegion="polite">
          Carregando sua escolha atual…
        </Text>
      ) : null}
      {isEditing && savedChoice === 'error' ? (
        <Notice message="Não deu para carregar sua escolha atual. Escolha uma opção e toque em Salvar." />
      ) : null}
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
            photo={mainPhoto}
            onPhotoError={reloadPhotos}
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
      {!isEditing ? (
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
      ) : null}
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: { flex: 1 },
  settings: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  settingsText: { flex: 1 },
});
