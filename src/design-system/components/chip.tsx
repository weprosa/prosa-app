import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { borderWidths, colors, motion, radii, sizes, spacing } from '../tokens';
import { Appear, usePressFeedback } from './motion-primitives';
import { Text } from './text';

export type ChipOption<T extends string> = { value: T; label: string };

export type ChipGroupProps<T extends string> = {
  label: string;
  options: readonly ChipOption<T>[];
  value: T | null;
  error?: string;
} & (
  | { allowDeselect?: false; onChange: (value: T) => void }
  | { allowDeselect: true; onChange: (value: T | null) => void }
);

/** Escolha única entre poucas opções, em pílulas que quebram linha. */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  allowDeselect,
  error,
}: ChipGroupProps<T>) {
  return (
    <View style={styles.container}>
      <Text variant="label">{label}</Text>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Chip
              key={option.value}
              label={option.label}
              selected={selected}
              onPress={() => {
                if (allowDeselect && selected) onChange(null);
                else onChange(option.value);
              }}
            />
          );
        })}
      </View>
      {error ? (
        <Appear>
          <Text variant="bodySmall" color="danger" accessibilityLiveRegion="polite">
            {error}
          </Text>
        </Appear>
      ) : null}
    </View>
  );
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const press = usePressFeedback(motion.pressScale.control);

  return (
    <Animated.View style={press.style}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected, checked: selected }}
        accessibilityLabel={label}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={({ pressed }) => [
          styles.chip,
          selected && styles.selected,
          pressed && !selected && styles.pressed,
        ]}
      >
        <Text variant="label" color={selected ? 'textOnPrimary' : 'text'}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    minHeight: sizes.touchTarget,
    // Recuo do Figma: três opções curtas cabem numa linha do telefone.
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: borderWidths.default,
    borderColor: colors.border,
    backgroundColor: colors.background,
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressed: { backgroundColor: colors.backgroundPressed },
});
