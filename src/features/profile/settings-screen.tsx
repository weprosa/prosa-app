import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import {
  IconButton,
  ListRow,
  Screen,
  SectionHeader,
  showToast,
  spacing,
  Text,
} from '@/design-system';
import type { PhotoVisibility } from '@/lib/photos';

import { logout, useMyProfile } from './my-profile-service';

const VISIBILITY_LABELS: Record<PhotoVisibility, string> = {
  visible: 'Visíveis',
  private: 'Privadas',
};

export function SettingsScreen() {
  const [loggingOut, setLoggingOut] = useState(false);
  const leaving = useRef(false);
  // Ao sair, para de buscar: um pedido sem sessão mostraria "Sua sessão expirou".
  const profile = useMyProfile(!loggingOut);

  function visibilityValue(): string {
    // Voltar da edição refaz a busca: o valor antigo não aparece como se fosse o atual.
    if (profile.isFetching || profile.isPending) return 'Carregando…';
    if (profile.isError) return 'Não deu para carregar. Toque para abrir.';
    const { photoVisibility } = profile.data;
    return photoVisibility ? VISIBILITY_LABELS[photoVisibility] : 'Toque para escolher';
  }

  function openVisibility() {
    if (profile.isError) void profile.refetch();
    // `navigate` não empilha a mesma tela em um toque duplo.
    router.navigate({ pathname: '/onboarding/visibility', params: { edit: '1' } });
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  }

  async function leave() {
    if (leaving.current) return;
    leaving.current = true;
    setLoggingOut(true);
    try {
      // No sucesso a pilha é trocada; a linha segue ocupada até esta tela sair.
      await logout();
    } catch {
      leaving.current = false;
      setLoggingOut(false);
      showToast({
        tone: 'error',
        title: 'Não deu para sair',
        message: 'Tente sair da conta de novo.',
      });
    }
  }

  function confirmLeave() {
    Alert.alert('Sair da conta?', 'Você pode entrar de novo quando quiser.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair da conta', style: 'destructive', onPress: () => void leave() },
    ]);
  }

  return (
    <Screen scroll>
      <View style={styles.back}>
        <IconButton icon="chevron-back" accessibilityLabel="Voltar" onPress={goBack} />
      </View>
      <Text variant="title" accessibilityRole="header">
        Configurações
      </Text>
      <View style={styles.sections}>
        <View style={styles.section}>
          <SectionHeader title="Privacidade" />
          <ListRow
            icon="eye-outline"
            label="Visibilidade das fotos"
            value={visibilityValue()}
            chevron
            disabled={loggingOut}
            onPress={openVisibility}
          />
        </View>
        <View style={styles.section}>
          <SectionHeader title="Conta" />
          <ListRow
            icon="log-out-outline"
            label="Sair da conta"
            tone="danger"
            busy={loggingOut}
            onPress={confirmLeave}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Alinha o traço do ícone com a margem da tela.
  back: { alignSelf: 'flex-start', marginLeft: -spacing.sm, marginBottom: spacing.xs },
  sections: { marginTop: spacing.xl, gap: spacing.xl },
  section: { gap: spacing.xs },
});
