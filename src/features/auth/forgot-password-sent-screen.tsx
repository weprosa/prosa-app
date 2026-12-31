import { useMutation } from '@tanstack/react-query';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import {
  Button,
  Screen,
  showToast,
  spacing,
  StatusHeader,
  Tag,
  Text,
  TextButton,
} from '@/design-system';
import { paramString } from '@/lib/route-params';

import { passwordResetErrorMessage, requestPasswordReset } from './auth-service';
import { AuthBackButton } from './components/auth-back-button';
import {
  passwordResetSecondsRemaining,
  startPasswordResetCooldown,
  usePasswordResetCooldown,
} from './password-reset-cooldown';
import { validateRecoveryEmail } from './validation';

export function ForgotPasswordSentScreen() {
  const params = useLocalSearchParams<{ email?: string | string[] }>();
  const email = paramString(params.email)?.trim();
  if (!email || validateRecoveryEmail(email)) return <Redirect href="/forgot-password" />;
  return <PasswordResetConfirmation email={email} />;
}

function PasswordResetConfirmation({ email }: { email: string }) {
  const remaining = usePasswordResetCooldown(email);
  const sending = useRef(false);
  const focused = useRef(false);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (router.canGoBack()) return false;
        router.replace('/forgot-password');
        return true;
      });
      return () => {
        focused.current = false;
        subscription.remove();
      };
    }, []),
  );

  const mutation = useMutation({
    mutationFn: requestPasswordReset,
    retry: false,
    onSuccess: (_response, sentEmail) => startPasswordResetCooldown(sentEmail),
    onError: (error) => {
      if (focused.current) showToast({ tone: 'error', title: passwordResetErrorMessage(error) });
    },
    onSettled: () => {
      sending.current = false;
    },
  });

  function resend() {
    if (
      !focused.current ||
      sending.current ||
      mutation.isPending ||
      passwordResetSecondsRemaining(email) > 0
    )
      return;
    sending.current = true;
    mutation.mutate(email);
  }

  const countdown = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
  const resendLabel = mutation.isPending
    ? 'Enviando...'
    : remaining > 0
      ? `Reenviar instruções em ${countdown}`
      : 'Reenviar instruções';

  return (
    <Screen scroll>
      <AuthBackButton
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/forgot-password'))}
      />
      <View style={styles.content}>
        <StatusHeader
          icon="mail-outline"
          title="Confira seu e-mail"
          message="Se houver uma conta vinculada ao e-mail informado, você receberá as instruções para redefinir sua senha."
        />
        <Tag icon="mail-outline" label={email} tone="neutral" />
        <View style={styles.resend}>
          <TextButton
            label={resendLabel}
            color="link"
            disabled={remaining > 0 || mutation.isPending}
            accessibilityState={{ busy: mutation.isPending }}
            onPress={resend}
          />
          <Text variant="bodySmall" color="textSecondary" align="center">
            Não encontrou? Veja também a caixa de spam.
          </Text>
        </View>
      </View>
      <View style={styles.footer}>
        <Button
          label="Voltar para entrar"
          variant="secondary"
          onPress={() => router.dismissTo('/sign-in')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', paddingTop: spacing.xxl * 2, gap: spacing.lg },
  resend: { alignSelf: 'stretch' },
  footer: { flex: 1, justifyContent: 'flex-end', paddingTop: spacing.xxl },
});
