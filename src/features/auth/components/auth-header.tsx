import { StyleSheet, View } from 'react-native';

import { spacing, Text } from '@/design-system';

import { AuthBackButton } from './auth-back-button';

type AuthHeaderProps = { title: string; subtitle?: string };

export function AuthHeader({ title, subtitle }: AuthHeaderProps) {
  return (
    <View style={styles.container}>
      <AuthBackButton />
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? (
        <Text color="textSecondary" style={styles.subtitle}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.lg },
  subtitle: { marginTop: spacing.xxs },
});
