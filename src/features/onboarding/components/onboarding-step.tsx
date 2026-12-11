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

// A transição entre etapas é da pilha (`step-transition.ts`, registrada no layout raiz).
// O conteúdo não anima por conta própria: um fade aqui somaria movimento ao empurrão e
// faria a tela chegar vazia.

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
      {/* Topo e progresso sem animação: refletem a etapa já no primeiro quadro. */}
      <View style={styles.topBar}>
        <View style={styles.back}>
          {showBack ? (
            <IconButton icon="chevron-back" accessibilityLabel="Voltar" onPress={goBack} />
          ) : null}
        </View>
        {!isEditing ? (
          <Text
            variant="bodySmall"
            color="textSecondary"
            style={styles.counter}
            // A barra abaixo já anuncia "Etapa N de 5"; evita leitura dupla.
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            {current} de {total}
          </Text>
        ) : null}
        <View style={styles.back} />
      </View>
      {!isEditing ? <ProgressSteps current={current} total={total} /> : null}

      <View style={styles.content}>
        <View style={styles.header}>
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? <Text color="textSecondary">{subtitle}</Text> : null}
        </View>

        <View style={styles.body}>{children}</View>
      </View>

      {/*
        A ação fica no fim do conteúdo rolável, não fixa sobre ele: com o teclado aberto,
        o Screen encolhe a área (KeyboardAvoidingView) e o botão nunca cobre o campo em
        foco; ele continua alcançável rolando até o fim.
      */}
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
  content: { marginTop: spacing.lg },
  header: { gap: spacing.xxs, marginBottom: spacing.lg },
  body: { gap: spacing.md },
  footer: { flex: 1, justifyContent: 'flex-end', paddingTop: spacing.xl, gap: spacing.xs },
});
