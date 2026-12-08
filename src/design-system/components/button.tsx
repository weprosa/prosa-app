import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';

import { borderWidths, colors, radii, sizes, spacing } from '../tokens';
import { Text } from './text';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  /** `primary`: a ação principal da tela (uma por tela). `secondary`: alternativas. */
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  icon?: ComponentProps<typeof Ionicons>['name'];
  size?: 'md' | 'sm';
};

export function Button({
  label,
  variant = 'primary',
  loading = false,
  icon,
  size = 'md',
  disabled = false,
  ...rest
}: ButtonProps) {
  const inactive = disabled || loading;
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: loading }}
      disabled={inactive}
      {...rest}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' && styles.small,
        isPrimary ? styles.primary : styles.secondary,
        pressed && (isPrimary ? styles.primaryPressed : styles.secondaryPressed),
        disabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.textOnPrimary : colors.text} />
      ) : (
        <>
          {icon ? (
            <Ionicons
              name={icon}
              size={sizes.fieldIcon}
              color={isPrimary ? colors.textOnPrimary : colors.text}
              accessible={false}
            />
          ) : null}
          <Text
            variant={isPrimary ? 'button' : 'buttonSecondary'}
            color={isPrimary ? 'textOnPrimary' : 'text'}
            numberOfLines={1}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    gap: spacing.xs,
    minHeight: sizes.button,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { minHeight: sizes.touchTarget, paddingHorizontal: spacing.md },
  primary: { backgroundColor: colors.primary },
  primaryPressed: { backgroundColor: colors.primaryPressed },
  secondary: {
    backgroundColor: colors.background,
    borderWidth: borderWidths.default,
    borderColor: colors.border,
  },
  secondaryPressed: { backgroundColor: colors.backgroundPressed },
  disabled: { opacity: 0.45 },
});
