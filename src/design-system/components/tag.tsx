import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radii, sizes, spacing } from '../tokens';
import { Text } from './text';

export type TagProps = {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  tone?: 'default' | 'neutral';
};

export function Tag({ label, icon, tone = 'default' }: TagProps) {
  const neutral = tone === 'neutral';
  return (
    <View style={styles.base}>
      <Ionicons
        name={icon}
        size={sizes.iconSmall}
        color={neutral ? colors.textSecondary : colors.link}
        accessible={false}
      />
      <Text variant={neutral ? 'label' : 'bodySmall'} style={styles.label}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    maxWidth: '100%',
  },
  label: { flexShrink: 1 },
});
