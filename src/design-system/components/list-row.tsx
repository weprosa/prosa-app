import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import Animated from 'react-native-reanimated';

import { colors, motion, radii, sizes, spacing } from '../tokens';
import { usePressFeedback } from './motion-primitives';
import { Text } from './text';

export type ListRowProps = Omit<PressableProps, 'children' | 'style'> & {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  /** Valor atual ou apoio curto, abaixo do rótulo. Entra no rótulo acessível. */
  value?: string;
  /** Indica que o toque abre outra tela. */
  chevron?: boolean;
  /** `danger`: ação de saída ou destrutiva. */
  tone?: 'default' | 'danger';
  /** Troca o ícone por um indicador e bloqueia novos toques. */
  busy?: boolean;
};

/** Linha tocável de listas curtas, como Configurações. A linha inteira é um único botão. */
export function ListRow({
  icon,
  label,
  value,
  chevron = false,
  tone = 'default',
  busy = false,
  disabled = false,
  onPressIn,
  onPressOut,
  ...rest
}: ListRowProps) {
  const inactive = disabled || busy;
  const color = disabled ? 'textDisabled' : tone === 'danger' ? 'danger' : 'text';
  const supportColor = disabled ? 'textDisabled' : 'textSecondary';
  // O fundo pressionado já responde ao toque: com reduzir movimento, não precisa de opacidade.
  const press = usePressFeedback(motion.pressScale.card, false);

  return (
    <Animated.View style={[styles.wrapper, press.style]}>
      <Pressable
        {...rest}
        accessibilityRole="button"
        accessibilityLabel={rest.accessibilityLabel ?? (value ? `${label}, ${value}` : label)}
        accessibilityState={{ disabled: !!inactive, busy }}
        disabled={inactive}
        onPressIn={(event) => {
          press.onPressIn();
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          press.onPressOut();
          onPressOut?.(event);
        }}
        style={({ pressed }) => [styles.row, pressed && !inactive && styles.pressed]}
      >
        <View style={styles.icon}>
          {busy ? (
            <ActivityIndicator size="small" color={colors[color]} />
          ) : (
            <Ionicons
              name={icon}
              size={sizes.icon}
              color={colors[color]}
              accessible={false}
              importantForAccessibility="no"
            />
          )}
        </View>
        <View style={styles.content}>
          <Text color={color}>{label}</Text>
          {value ? (
            <Text variant="bodySmall" color={supportColor}>
              {value}
            </Text>
          ) : null}
        </View>
        {chevron ? (
          <Ionicons
            name="chevron-forward"
            size={sizes.iconSmall}
            color={colors[supportColor]}
            accessible={false}
            importantForAccessibility="no"
          />
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // O fundo pressionado avança sobre a margem da tela; o ícone segue alinhado ao conteúdo.
  wrapper: { marginHorizontal: -spacing.sm },
  row: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radii.field,
  },
  pressed: { backgroundColor: colors.backgroundPressed },
  // Largura fixa: o rótulo não se move quando o indicador entra no lugar do ícone.
  icon: { width: sizes.icon, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1 },
});
