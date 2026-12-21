import { Image } from 'expo-image';
import { Stack, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Linking, StyleSheet, View } from 'react-native';

import { Button, Notice, Screen, showToast, spacing, Text, TextButton } from '@/design-system';
import { syncLocation } from '@/lib/location-sync';
import { resetTo } from '@/lib/navigation';
import { checkLocationPermission } from '@/lib/permissions';

const ILLUSTRATION = { width: 136, height: 96 };
const LOCATION_LIMITED_MESSAGE =
  'Sem sua localização, você pode ficar sem sugestões. Você pode liberar o acesso depois nos Ajustes.';
const LOCATION_RETRY_MESSAGE =
  'Não conseguimos salvar sua localização agora. Você pode ficar sem sugestões. Tente de novo mais tarde.';

export function StoryDoneScreen() {
  const isFocused = useIsFocused();
  const [locating, setLocating] = useState(false);
  const [locationBlocked, setLocationBlocked] = useState(false);
  const locationRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => locationRequest.current?.abort();
  }, []);

  useEffect(() => {
    if (!isFocused) return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [isFocused]);

  // Voltando dos Ajustes com a permissão liberada, o aviso de bloqueio some. O envio da
  // posição já acontece na volta do segundo plano (use-location-sync).
  useEffect(() => {
    if (!locationBlocked) return;

    let wentToBackground = false;
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background') wentToBackground = true;
      if (nextState !== 'active' || !wentToBackground) return;
      wentToBackground = false;
      void checkLocationPermission().then(
        (permission) => {
          if (permission !== 'blocked') setLocationBlocked(false);
        },
        () => undefined,
      );
    });
    return () => subscription.remove();
  }, [locationBlocked]);

  function completeOnboarding(message?: string) {
    if (message) {
      showToast({
        tone: 'success',
        title: 'Seu perfil está pronto',
        message,
      });
    }
    resetTo('/home');
  }

  async function viewMatches() {
    if (locationRequest.current) return;

    const controller = new AbortController();
    locationRequest.current = controller;
    setLocating(true);

    try {
      const result = await syncLocation({ prompt: true, force: true, signal: controller.signal });
      if (controller.signal.aborted) return;

      setLocationBlocked(result.status === 'blocked');
      switch (result.status) {
        case 'sent':
        case 'unchanged':
        case 'no-session':
        case 'onboarding-incomplete':
          completeOnboarding();
          break;
        case 'denied':
          completeOnboarding(LOCATION_LIMITED_MESSAGE);
          break;
        case 'blocked':
          break;
        case 'unavailable':
        case 'failed':
          completeOnboarding(LOCATION_RETRY_MESSAGE);
          break;
      }
    } finally {
      locationRequest.current = null;
      if (!controller.signal.aborted) setLocating(false);
    }
  }

  async function openLocationSettings() {
    try {
      await Linking.openSettings();
    } catch {
      showToast({
        tone: 'error',
        title: 'Não deu para abrir os Ajustes',
        message: 'Abra os Ajustes do aparelho para permitir a localização ou continue sem ela.',
      });
    }
  }

  return (
    <Screen scroll>
      {/* Sem gesto de voltar no iOS: o fluxo da narrativa já terminou. */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <View style={styles.body}>
        <Image
          source={require('../../../../assets/images/story-done.svg')}
          style={styles.illustration}
          accessible={false}
        />
        <View style={styles.header}>
          <Text variant="title" align="center" accessibilityRole="header">
            Tudo pronto
          </Text>
          <Text color="textSecondary" align="center">
            Agora a gente vai encontrar pessoas que combinam com o que você contou.
          </Text>
        </View>
      </View>
      <View style={styles.footer}>
        {locationBlocked ? (
          <View accessibilityLiveRegion="polite">
            <Notice
              icon="location-outline"
              message="Sua localização está desligada nos Ajustes. Sem ela, você pode ficar sem sugestões. Você pode liberar o acesso agora ou depois."
            />
            <TextButton
              label="Abrir Ajustes"
              disabled={locating}
              onPress={() => void openLocationSettings()}
            />
          </View>
        ) : (
          <Text variant="bodySmall" color="textSecondary" align="center">
            Para mostrar pessoas perto de você, vamos pedir sua localização. Usamos só a região
            aproximada.
          </Text>
        )}
        <Button label="Ver meus matches" loading={locating} onPress={() => void viewMatches()} />
        {locationBlocked ? (
          <TextButton
            label="Continuar sem localização"
            disabled={locating}
            onPress={() => {
              if (!locationRequest.current) completeOnboarding(LOCATION_LIMITED_MESSAGE);
            }}
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.lg,
  },
  illustration: { width: ILLUSTRATION.width, height: ILLUSTRATION.height },
  header: { gap: spacing.xxs },
  footer: { paddingTop: spacing.xl, gap: spacing.md },
});
