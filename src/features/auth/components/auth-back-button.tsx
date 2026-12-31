import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { IconButton, spacing } from '@/design-system';

export function AuthBackButton({ onPress }: { onPress?: () => void }) {
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={styles.back}>
      <IconButton icon="chevron-back" accessibilityLabel="Voltar" onPress={onPress ?? goBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Alinha o traço do ícone, e não a área de toque, com a margem do texto.
  back: { marginLeft: -spacing.sm, marginBottom: spacing.xs },
});
