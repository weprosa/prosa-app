import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radii, sizes, spacing } from '../tokens';
import { Text } from './text';

export type StatusHeaderProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  message: string;
};

/** Cabeçalho centralizado de confirmação, com ícone decorativo. */
export function StatusHeader({ icon, title, message }: StatusHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.circle}>
        <Ionicons
          name={icon}
          size={sizes.icon}
          color={colors.primary}
          accessible={false}
          importantForAccessibility="no"
        />
      </View>
      <View style={styles.copy}>
        <Text variant="headline" align="center" accessibilityRole="header">
          {title}
        </Text>
        <Text color="textSecondary" align="center">
          {message}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.lg },
  circle: {
    width: sizes.statusHeaderCircle,
    height: sizes.statusHeaderCircle,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { gap: spacing.md },
});
