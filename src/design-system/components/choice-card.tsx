import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { borderWidths, colors, motion, radii, sizes, spacing } from '../tokens';
import { StateLayer, usePressFeedback, useTransition } from './motion-primitives';
import { Text } from './text';

// O preenchimento do rádio cresce a partir deste tamanho relativo ao marcar.
const RADIO_FILL_FROM = 0.6;
// Em repouso a borda é fina; selecionado, o contorno de ênfase cobre a borda por fora.
// A diferença entra no recuo interno, então o conteúdo não se move entre os estados.
const SELECTED_EXTRA_BORDER = borderWidths.emphasis - borderWidths.default;

export type ChoiceCardProps = {
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Escolha única com prévia opcional. O cartão inteiro é o alvo do rádio. */
export function ChoiceCard({
  title,
  description,
  selected,
  onPress,
  children,
  style,
}: ChoiceCardProps) {
  const press = usePressFeedback(motion.pressScale.card);
  const selection = useTransition(selected);
  const radioFillStyle = useAnimatedStyle(() => {
    const value = selection.get();
    return {
      opacity: value,
      transform: [{ scale: RADIO_FILL_FROM + (1 - RADIO_FILL_FROM) * value }],
    };
  });

  return (
    <Animated.View style={[styles.wrapper, style, press.style]}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={`${title}. ${description}`}
        accessibilityState={{ checked: selected }}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={styles.card}
      >
        <StateLayer visible={selected} style={styles.selectedLayer} />
        {children}
        <View style={styles.titleRow}>
          <View style={styles.radio}>
            <Animated.View style={[styles.radioFill, radioFillStyle]}>
              <Ionicons
                name="checkmark"
                size={sizes.iconSmall}
                color={colors.textOnPrimary}
                accessible={false}
                importantForAccessibility="no"
              />
            </Animated.View>
          </View>
          <Text variant="label" style={styles.title}>
            {title}
          </Text>
        </View>
        <Text variant="bodySmall" color="textSecondary">
          {description}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // `style` da tela (ex.: `flex: 1`) vai no invólucro, que também recebe a escala do toque.
  wrapper: { minWidth: spacing.none },
  card: {
    flexGrow: 1,
    minWidth: spacing.none,
    minHeight: sizes.touchTarget,
    padding: spacing.xs + SELECTED_EXTRA_BORDER,
    gap: spacing.xs,
    borderRadius: radii.card,
    borderWidth: borderWidths.default,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  // Estado selecionado desenhado por cima da borda base, para trocar só por opacidade.
  selectedLayer: {
    position: 'absolute',
    top: -borderWidths.default,
    right: -borderWidths.default,
    bottom: -borderWidths.default,
    left: -borderWidths.default,
    borderRadius: radii.card,
    borderWidth: borderWidths.emphasis,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  title: { flex: 1 },
  radio: {
    width: sizes.choiceIndicator,
    height: sizes.choiceIndicator,
    flexShrink: 0,
    borderRadius: radii.pill,
    borderWidth: borderWidths.default,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioFill: {
    position: 'absolute',
    top: -borderWidths.default,
    right: -borderWidths.default,
    bottom: -borderWidths.default,
    left: -borderWidths.default,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
