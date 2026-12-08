import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button, colors, Notice, spacing, Text } from '@/design-system';

type ProfileStatusProps = { error?: boolean; retrying?: boolean; onRetry: () => void };

export function ProfileStatus({ error, retrying, onRetry }: ProfileStatusProps) {
  return (
    <View style={styles.status} accessibilityLiveRegion="polite">
      {error ? (
        <>
          <Notice message="Não deu para carregar o perfil. Confira sua conexão e tente de novo." />
          <Button label="Tentar de novo" variant="secondary" loading={retrying} onPress={onRetry} />
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.primary} />
          <Text color="textSecondary" align="center">
            Carregando perfil…
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  status: { flex: 1, justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.lg },
});
