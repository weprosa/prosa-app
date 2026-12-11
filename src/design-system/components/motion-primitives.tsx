import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
  type WithTimingConfig,
} from 'react-native-reanimated';

import { motion } from '../tokens';

// Peças internas de movimento do design system; não são exportadas em `@/design-system`.
// Tudo roda na thread de UI e anima só `transform` e `opacity` (ADR 0007). Com reduzir
// movimento ligado, `ReduceMotion.System` leva cada animação direto ao valor final.

type Curve = keyof typeof motion.easing;

const PRESS_IN = motion.instant;
const PRESS_OUT = motion.fast;
const PRESS_OPACITY = motion.pressOpacity;

/** Configuração de `withTiming` com duração e curva do token. */
export function timing(duration: number, curve: Curve = 'standard'): WithTimingConfig {
  return { duration, easing: motion.easing[curve], reduceMotion: ReduceMotion.System };
}

/**
 * Valor de 0 a 1 que acompanha `active`. Começa no estado atual (sem animar na montagem),
 * a não ser que `from` diga outro ponto de partida.
 */
export function useTransition(
  active: boolean,
  duration: number = motion.fast,
  curve: Curve = 'standard',
  from?: number,
): SharedValue<number> {
  const progress = useSharedValue(from ?? (active ? 1 : 0));
  useEffect(() => {
    progress.set(withTiming(active ? 1 : 0, timing(duration, curve)));
  }, [active, duration, curve, progress]);
  return progress;
}

/**
 * Feedback de pressionar: escala sutil. Com reduzir movimento, não escala; se
 * `dimWhenReduced`, troca a escala por opacidade para o toque continuar visível.
 */
export function usePressFeedback(scale: number = motion.pressScale.control, dimIfReduced = true) {
  const reducedMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const style = useAnimatedStyle(() => {
    const amount = pressed.get();
    return {
      opacity: reducedMotion && dimIfReduced ? 1 - amount * (1 - PRESS_OPACITY) : 1,
      transform: [{ scale: reducedMotion ? 1 : 1 - amount * (1 - scale) }],
    };
  });

  return {
    style,
    onPressIn: () => pressed.set(withTiming(1, timing(PRESS_IN))),
    onPressOut: () => pressed.set(withTiming(0, timing(PRESS_OUT))),
  };
}

type AppearProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** `false` monta já visível (ex.: conteúdo que estava lá quando a tela abriu). */
  animate?: boolean;
  /** Escala inicial; 1 é só fade. */
  scaleFrom?: number;
  duration?: number;
  pointerEvents?: 'none' | 'box-none';
};

/** Entrada por fade (e escala opcional) ao montar. Sem saída animada. */
export function Appear({
  children,
  style,
  animate = true,
  scaleFrom = 1,
  duration = motion.base,
  pointerEvents,
}: AppearProps) {
  const progress = useTransition(true, duration, 'emphasized', animate ? 0 : 1);
  const animatedStyle = useAnimatedStyle(() => {
    const value = progress.get();
    return {
      opacity: value,
      transform: [{ scale: scaleFrom + (1 - scaleFrom) * value }],
    };
  });

  return (
    <Animated.View pointerEvents={pointerEvents} style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

/**
 * Camada decorativa que aparece por opacidade conforme `visible`. Serve para trocar
 * borda e fundo sem animar cor: o estado ativo é desenhado por cima do estado base.
 */
export function StateLayer({
  visible,
  style,
  duration = motion.fast,
}: {
  visible: boolean;
  style: StyleProp<ViewStyle>;
  duration?: number;
}) {
  const progress = useTransition(visible, duration);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  return (
    <Animated.View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[style, animatedStyle]}
    />
  );
}
