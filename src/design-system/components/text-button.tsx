import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { colors, sizes, spacing } from '../tokens';
import { Text } from './text';

export type TextButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  color?: 'text' | 'link';
  /** `muted`: ação discreta em texto de apoio. */
  tone?: 'default' | 'muted';
};

/** Botão de texto sem sublinhado, com alvo de toque mínimo de 48. */
export function TextButton({
  label,
  tone = 'default',
  icon,
  color = 'text',
  ...rest
}: TextButtonProps) {
  const muted = tone === 'muted';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={spacing.xs}
      {...rest}
      style={({ pressed }) => [styles.base, pressed && styles.pressed]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={sizes.iconSmall}
          color={muted ? colors.textSecondary : colors[color]}
          accessible={false}
        />
      ) : null}
      <Text variant={muted ? 'bodySmall' : 'label'} color={muted ? 'textSecondary' : color}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    gap: spacing.xs,
    minHeight: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  pressed: { opacity: 0.6 },
});
