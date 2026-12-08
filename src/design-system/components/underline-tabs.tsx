import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { borderWidths, colors, sizes, spacing } from '../tokens';
import { Text } from './text';

export type UnderlineTabOption<T extends string> = {
  value: T;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
};
export type UnderlineTabsProps<T extends string> = {
  options: readonly UnderlineTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
};

export function UnderlineTabs<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: UnderlineTabsProps<T>) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={accessibilityLabel} style={styles.row}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.tab,
              selected && styles.selected,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={option.icon}
              size={sizes.iconSmall}
              color={selected ? colors.text : colors.textSecondary}
              accessible={false}
            />
            <Text variant="label" color={selected ? 'text' : 'textSecondary'} style={styles.label}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderBottomWidth: borderWidths.default,
    borderBottomColor: colors.divider,
  },
  tab: {
    flex: 1,
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
    borderBottomWidth: borderWidths.emphasis,
    borderBottomColor: colors.transparent,
  },
  selected: { borderBottomColor: colors.primary },
  pressed: { backgroundColor: colors.backgroundPressed },
  label: { flexShrink: 1 },
});
