import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { colors, radii, sizes, spacing } from '../tokens';
import { Badge } from './badge';

export type IconButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  icon: ComponentProps<typeof Ionicons>['name'];
  accessibilityLabel: string;
  variant?: 'plain' | 'surface' | 'primary';
  badge?: number;
};

export function IconButton({
  icon,
  variant = 'plain',
  badge,
  disabled,
  accessibilityLabel,
  ...rest
}: IconButtonProps) {
  const count = badge && Number.isFinite(badge) ? Math.floor(badge) : 0;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      {...rest}
      accessibilityLabel={
        count > 0 ? `${accessibilityLabel}, ${count} não lidas` : accessibilityLabel
      }
      style={({ pressed }) => [
        styles.base,
        variant === 'surface' && styles.surface,
        variant === 'primary' && styles.primary,
        pressed && (variant === 'primary' ? styles.primaryPressed : styles.pressed),
        disabled && styles.disabled,
      ]}
    >
      <Ionicons
        name={icon}
        size={sizes.icon}
        color={variant === 'primary' ? colors.textOnPrimary : colors.text}
        accessible={false}
      />
      {count > 0 ? (
        <View
          style={styles.badge}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Badge count={count} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.primary },
  primaryPressed: { backgroundColor: colors.primaryPressed },
  disabled: { opacity: 0.45 },
  surface: { backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.backgroundPressed },
  badge: { position: 'absolute', top: spacing.none, right: spacing.none },
});
