import { StyleSheet, View } from 'react-native';

import { colors, radii, sizes, spacing } from '../tokens';
import { Text } from './text';

export type BadgeProps = { count?: number; dot?: boolean; accessibilityLabel?: string };

export function Badge({ count = 0, dot = false, accessibilityLabel }: BadgeProps) {
  const value = Math.floor(count);
  if (!dot && (!Number.isFinite(value) || value < 1)) return null;
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? (dot ? 'Há novidades' : `${value} não lidas`)}
      style={[styles.base, dot ? styles.dot : styles.number]}
    >
      {!dot ? (
        <Text variant="badge" color="textOnPrimary" accessible={false}>
          {value > 99 ? '99+' : value}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.link,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: { minWidth: sizes.badge, minHeight: sizes.badge, paddingHorizontal: spacing.xxs },
  dot: { width: sizes.badgeDot, height: sizes.badgeDot, backgroundColor: colors.primary },
});
