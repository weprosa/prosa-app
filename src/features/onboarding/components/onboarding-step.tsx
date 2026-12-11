import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  Button,
  IconButton,
  ProgressSteps,
  Screen,
  sizes,
  spacing,
  Text,
  TextButton,
} from '@/design-system';

import { stepPosition, type OnboardingStepId } from '../steps';
import { useIsEditingOnboarding } from '../use-onboarding';

type OnboardingStepProps = {
  step: OnboardingStepId;
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Rótulo do botão principal. Padrão: "Salvar" em edição; "Continuar" no primeiro acesso. */
  actionLabel?: string;
  actionDisabled?: boolean;
  secondaryAction?: { label: string; onPress: () => void };
  onContinue: () => void;
  loading?: boolean;
};

/** Moldura das etapas: em edição, oculta o progresso e troca a ação para salvar. */
export function OnboardingStep({
  step,
  title,
  subtitle,
  children,
  actionLabel,
  actionDisabled,
  secondaryAction,
  onContinue,
  loading,
}: OnboardingStepProps) {
  const isEditing = useIsEditingOnboarding();
  const { current, total, previous } = stepPosition(step);
  const showBack = isEditing || router.canGoBack() || previous !== undefined;
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else if (isEditing) router.replace('/profile');
    else if (previous) router.replace(previous.href);
  };

  return (
    <Screen scroll>
      <View style={styles.topBar}>
        <View style={styles.back}>
          {showBack ? (
            <IconButton icon="chevron-back" accessibilityLabel="Voltar" onPress={goBack} />
          ) : null}
        </View>
        {!isEditing ? (
          <Text variant="bodySmall" color="textSecondary" style={styles.counter}>
            {current} de {total}
          </Text>
        ) : null}
        <View style={styles.back} />
      </View>
      {!isEditing ? <ProgressSteps current={current} total={total} /> : null}

      <View style={styles.header}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text color="textSecondary">{subtitle}</Text> : null}
      </View>

      <View style={styles.body}>{children}</View>

      <View style={styles.footer}>
        <Button
          label={actionLabel ?? (isEditing ? 'Salvar' : 'Continuar')}
          loading={loading}
          disabled={actionDisabled}
          onPress={onContinue}
        />
        {!isEditing && secondaryAction ? (
          <TextButton
            label={secondaryAction.label}
            onPress={secondaryAction.onPress}
            disabled={loading || actionDisabled}
            tone="muted"
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xs },
  // Alinha o traço do ícone com a margem; a coluna vazia à direita centraliza o contador.
  back: { width: sizes.touchTarget, minHeight: sizes.touchTarget, marginLeft: -spacing.sm },
  counter: { flex: 1, textAlign: 'center' },
  header: { gap: spacing.xxs, marginTop: spacing.lg, marginBottom: spacing.lg },
  body: { gap: spacing.md },
  footer: { flex: 1, justifyContent: 'flex-end', paddingTop: spacing.xl, gap: spacing.xs },
});
