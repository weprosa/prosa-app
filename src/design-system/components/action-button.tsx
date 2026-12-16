import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';
import Animated from 'react-native-reanimated';

import { borderWidths, colors, motion, radii, sizes, spacing } from '../tokens';
import { usePressFeedback } from './motion-primitives';
import { Text } from './text';

export type ActionButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  variant?: 'primary' | 'secondary';
  loading?: boolean;
};

/** Ação com rótulo que quebra linha, inclusive em pares e com fonte ampliada. */
export function ActionButton({
  label,
  icon,
  variant = 'primary',
  loading = false,
  disabled = false,
  onPressIn,
  onPressOut,
  ...rest
}: ActionButtonProps) {
  const inactive = disabled || loading;
  const primary = variant === 'primary';
  const color = disabled ? 'textDisabled' : primary ? 'textOnPrimary' : 'text';
  const press = usePressFeedback(motion.pressScale.control, false);

  return (
    <Animated.View style={press.style}>
      <Pressable
        {...rest}
        accessibilityRole="button"
        accessibilityLabel={rest.accessibilityLabel ?? label}
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        onPressIn={(event) => {
          press.onPressIn();
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          press.onPressOut();
          onPressOut?.(event);
        }}
        style={({ pressed }) => [
          styles.base,
          primary ? styles.primary : styles.secondary,
          pressed && !inactive && (primary ? styles.primaryPressed : styles.secondaryPressed),
          disabled && styles.disabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={colors[color]} />
        ) : (
          <>
            {icon ? (
              <Ionicons
                name={icon}
                size={sizes.fieldIcon}
                color={colors[color]}
                accessible={false}
              />
            ) : null}
            <Text
              variant={primary ? 'button' : 'buttonSecondary'}
              color={color}
              align="center"
              style={styles.label}
            >
              {label}
            </Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.button,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: borderWidths.default,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  label: { flexShrink: 1 },
  primary: { backgroundColor: colors.primary, borderColor: colors.primary },
  secondary: { backgroundColor: colors.background, borderColor: colors.border },
  primaryPressed: { backgroundColor: colors.primaryPressed, borderColor: colors.primaryPressed },
  secondaryPressed: { backgroundColor: colors.backgroundPressed },
  disabled: { backgroundColor: colors.disabledBackground, borderColor: colors.disabledBackground },
});
