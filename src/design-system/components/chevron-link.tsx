import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { colors, sizes, spacing } from '../tokens';
import { Text } from './text';

/** Link de navegação com chevron à direita e alvo mínimo de 48pt. */
export function ChevronLink({
  label,
  disabled,
  ...rest
}: Omit<PressableProps, 'children' | 'style'> & { label: string }) {
  const color = disabled ? 'textDisabled' : 'link';
  return (
    <Pressable
      {...rest}
      accessibilityRole="link"
      accessibilityLabel={rest.accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Text variant="link" color={color} style={styles.label}>
        {label}
      </Text>
      <Ionicons
        name="chevron-forward"
        size={sizes.iconSmall}
        color={colors[color]}
        accessible={false}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.xs,
  },
  label: { flexShrink: 1 },
  pressed: { backgroundColor: colors.backgroundPressed },
});
