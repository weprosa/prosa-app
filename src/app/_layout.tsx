import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { PlayfairDisplay_400Regular } from '@expo-google-fonts/playfair-display/400Regular';
import { PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display/400Regular_Italic';
import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display/600SemiBold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { colors, showToast, ToastHost } from '@/design-system';
import {
  ONBOARDING_STEP_ROUTES,
  useStepTransitionOptions,
} from '@/features/onboarding/components/step-transition';
import { onSessionExpired } from '@/lib/api/client';
import { resetLocationSync } from '@/lib/location-sync';
import { resetTo } from '@/lib/navigation';
import { resetPhotoStore } from '@/lib/photos';
import { queryClient } from '@/lib/query-client';
import { resetSocialStore } from '@/lib/social';
import { useLocationSyncOnForeground } from '@/lib/use-location-sync';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useLocationSyncOnForeground();
  const stepTransition = useStepTransitionOptions();
  const pathname = usePathname();
  // Importar cada peso pelo subcaminho mantém fora do bundle os pesos não usados.
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    PlayfairDisplay_600SemiBold,
  });
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready && pathname !== '/') void SplashScreen.hideAsync();
  }, [ready, pathname]);

  useEffect(() => {
    return onSessionExpired(() => {
      resetLocationSync();
      resetSocialStore();
      resetPhotoStore();
      queryClient.clear();
      showToast({
        tone: 'error',
        title: 'Sua sessão expirou',
        message: 'Entre de novo para continuar.',
      });
      resetTo('/sign-in');
    });
  }, []);

  if (!ready) return null;

  return (
    <GestureHandlerRootView>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          {ONBOARDING_STEP_ROUTES.map((name) => (
            <Stack.Screen key={name} name={name} options={stepTransition} />
          ))}
        </Stack>
        <ToastHost />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
