import { useMutation } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Screen, showToast, sizes, spacing, TextField } from '@/design-system';

import {
  passwordResetEmailError,
  passwordResetErrorMessage,
  requestPasswordReset,
} from './auth-service';
import { AuthHeader } from './components/auth-header';
import {
  passwordResetSecondsRemaining,
  startPasswordResetCooldown,
} from './password-reset-cooldown';
import { validateRecoveryEmail } from './validation';

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [showValidation, setShowValidation] = useState(false);
  const [serverError, setServerError] = useState<{ email: string; message: string }>();
  const sending = useRef(false);
  const focused = useRef(false);
  const navigating = useRef(false);

  // O callback estável libera a trava só ao recuperar foco, não a cada render.
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      navigating.current = false;
      return () => {
        focused.current = false;
      };
    }, []),
  );
  const validationError = validateRecoveryEmail(email);
  const valid = !validationError;
  const error = email.trim()
    ? serverError?.email === email.trim()
      ? serverError.message
      : showValidation
        ? validationError
        : undefined
    : undefined;

  function showSent(sentEmail: string) {
    if (!focused.current || navigating.current) return;
    navigating.current = true;
    router.push({ pathname: '/forgot-password-sent', params: { email: sentEmail } });
  }

  const mutation = useMutation({
    mutationFn: requestPasswordReset,
    retry: false,
    onSuccess: (_response, sentEmail) => {
      startPasswordResetCooldown(sentEmail);
      showSent(sentEmail);
    },
    onError: (error, sentEmail) => {
      if (!focused.current) return;
      const message = passwordResetEmailError(error);
      if (message && sentEmail === email.trim()) setServerError({ email: sentEmail, message });
      else showToast({ tone: 'error', title: message ?? passwordResetErrorMessage(error) });
    },
    onSettled: () => {
      sending.current = false;
    },
  });

  function submit() {
    // O teclado pode enviar mesmo com o botão desabilitado; o ref fecha a janela entre renders.
    if (
      !focused.current ||
      navigating.current ||
      sending.current ||
      mutation.isPending ||
      validateRecoveryEmail(email)
    )
      return;
    const sentEmail = email.trim();
    if (passwordResetSecondsRemaining(sentEmail) > 0) {
      showSent(sentEmail);
      return;
    }
    setServerError(undefined);
    sending.current = true;
    mutation.mutate(sentEmail);
  }

  return (
    <Screen scroll>
      <AuthHeader
        title="Esqueceu sua senha?"
        subtitle="Informe o e-mail da sua conta para receber as instruções de recuperação."
      />
      <View style={styles.field}>
        <TextField
          label="E-mail"
          placeholder="voce@email.com"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setServerError(undefined);
            if (!value.trim() || !validateRecoveryEmail(value)) setShowValidation(false);
          }}
          onBlur={() => setShowValidation(!!email.trim() && !!validationError)}
          error={error}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
      </View>
      <View style={styles.action}>
        <Button
          label="Enviar instruções"
          disabled={!valid && !mutation.isPending}
          loading={mutation.isPending}
          loadingLabel="Enviando..."
          onPress={submit}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: sizes.field + spacing.xxl },
  action: { marginTop: spacing.xl },
});
