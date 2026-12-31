import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, type ComponentProps } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  type PressableProps,
} from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { borderWidths, colors, motion, radii, sizes, spacing } from '../tokens';
import { usePressFeedback, useTransition } from './motion-primitives';
import { Text } from './text';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  /** `primary`: a ação principal da tela (uma por tela). `secondary`: alternativas. */
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  /** Texto visível e anunciado ao lado do indicador durante o envio. */
  loadingLabel?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  size?: 'md' | 'sm';
};

export function Button({
  label,
  variant = 'primary',
  loading = false,
  loadingLabel,
  icon,
  size = 'md',
  disabled = false,
  onPressIn,
  onPressOut,
  accessibilityLabel,
  ...rest
}: ButtonProps) {
  const inactive = !!disabled || loading;
  const isPrimary = variant === 'primary';
  const enabledColor = isPrimary ? 'textOnPrimary' : 'text';
  const activeStyle = isPrimary ? styles.primary : styles.secondary;
  const pressedStyle = isPrimary ? styles.primaryPressed : styles.secondaryPressed;
  // O fundo pressionado já dá o retorno visual; com reduzir movimento, não escurece de novo.
  const press = usePressFeedback(motion.pressScale.control, false);
  // Habilitado e desabilitado são duas camadas completas (fundo e conteúdo), trocadas por
  // opacidade: o texto muda de cor junto com o fundo, sem quadro de branco sobre cinza.
  const enabled = useTransition(!disabled);
  const enabledStyle = useAnimatedStyle(() => ({ opacity: enabled.get() }));
  const disabledStyle = useAnimatedStyle(() => ({ opacity: 1 - enabled.get() }));

  useEffect(() => {
    // Android usa a live region; iOS precisa do anúncio explícito.
    if (loading && loadingLabel && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(loadingLabel);
    }
  }, [loading, loadingLabel]);

  function content(color: 'textOnPrimary' | 'text' | 'textDisabled') {
    if (loading) {
      return (
        <>
          <ActivityIndicator color={colors[color]} />
          {loadingLabel ? (
            <Text
              variant={isPrimary ? 'button' : 'buttonSecondary'}
              color={color}
              numberOfLines={1}
            >
              {loadingLabel}
            </Text>
          ) : null}
        </>
      );
    }
    return (
      <>
        {icon ? (
          <Ionicons name={icon} size={sizes.fieldIcon} color={colors[color]} accessible={false} />
        ) : null}
        <Text variant={isPrimary ? 'button' : 'buttonSecondary'} color={color} numberOfLines={1}>
          {label}
        </Text>
      </>
    );
  }

  return (
    <Animated.View style={press.style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={loading && loadingLabel ? loadingLabel : (accessibilityLabel ?? label)}
        accessibilityLiveRegion={loadingLabel ? 'polite' : undefined}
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
        {...rest}
        style={[styles.base, size === 'sm' && styles.small]}
      >
        {({ pressed }) => (
          <>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.layer,
                activeStyle,
                pressed && !inactive && pressedStyle,
                enabledStyle,
              ]}
            />
            {/* O conteúdo habilitado fica no fluxo e define a largura do botão. */}
            <Animated.View pointerEvents="none" style={[styles.content, enabledStyle]}>
              {content(enabledColor)}
            </Animated.View>
            <Animated.View
              pointerEvents="none"
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              style={[
                styles.layer,
                styles.disabled,
                styles.content,
                size === 'sm' ? styles.contentInsetSmall : styles.contentInset,
                disabledStyle,
              ]}
            >
              {content('textDisabled')}
            </Animated.View>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.button,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { minHeight: sizes.touchTarget, paddingHorizontal: spacing.md },
  layer: { ...StyleSheet.absoluteFill, borderRadius: radii.pill },
  content: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // A camada desabilitada é absoluta: repete o recuo do botão para o texto não encostar.
  contentInset: { paddingHorizontal: spacing.lg },
  contentInsetSmall: { paddingHorizontal: spacing.md },
  primary: { backgroundColor: colors.primary },
  primaryPressed: { backgroundColor: colors.primaryPressed },
  secondary: {
    backgroundColor: colors.background,
    borderWidth: borderWidths.default,
    borderColor: colors.border,
  },
  secondaryPressed: { backgroundColor: colors.backgroundPressed },
  disabled: {
    backgroundColor: colors.disabledBackground,
    borderWidth: borderWidths.default,
    borderColor: colors.disabledBackground,
  },
});
