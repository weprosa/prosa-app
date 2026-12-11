import { Easing } from 'react-native-reanimated';

/**
 * Movimento do design system. Durações em milissegundos; curvas para `withTiming`.
 * Anime só `transform` e `opacity` (ADR 0007) e respeite reduzir movimento.
 */
export const motion = {
  /** Resposta ao toque (pressionar). */
  instant: 100,
  /** Troca de estado pequena: seleção, foco, habilitar, soltar o toque. */
  fast: 180,
  /** Elemento que aparece: foto, erro, sobreposição de envio. */
  base: 240,
  /** Progresso que avança: barra de etapas. */
  slow: 320,
  easing: {
    /** Padrão para trocas de estado: sai rápido, assenta suave. */
    standard: Easing.bezier(0.2, 0, 0, 1),
    /** Entrada de elemento e progresso: desacelera mais no fim. */
    emphasized: Easing.bezier(0.05, 0.7, 0.1, 1),
  },
  /** Escala ao pressionar, por tamanho do alvo: quanto maior, mais sutil. */
  pressScale: {
    card: 0.98,
    control: 0.97,
    icon: 0.9,
  },
  /** Opacidade ao pressionar quando reduzir movimento está ligado (sem escala). */
  pressOpacity: 0.8,
  /** Escala inicial de elementos que entram (foto, check do rádio). */
  enterScale: 0.96,
} as const;
