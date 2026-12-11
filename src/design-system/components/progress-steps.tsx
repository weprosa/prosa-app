import { StyleSheet, View } from 'react-native';
import Animated, { Keyframe, ReduceMotion } from 'react-native-reanimated';

import { colors, motion, radii, sizes, spacing } from '../tokens';

export type ProgressStepsProps = {
  /** Etapa atual, começando em 1. */
  current: number;
  total: number;
};

// O preenchimento do trecho atual avança da esquerda. É uma animação de entrada (layout
// animation): o estado de repouso é o estilo estático, então, se a animação não rodar
// (reduzir movimento, tela montada fora de vista), o trecho aparece cheio, nunca vazio.
const segmentEntrance = new Keyframe({
  0: { transform: [{ scaleX: 0 }] },
  100: { transform: [{ scaleX: 1 }], easing: motion.easing.emphasized },
})
  .duration(motion.slow)
  .reduceMotion(ReduceMotion.System);

/**
 * Barra segmentada de um fluxo em etapas. A etapa atual e as anteriores ficam preenchidas.
 * O trecho da etapa atual avança ao montar (cada etapa costuma ser uma tela nova); um
 * trecho que passa a ficar cheio depois também entra assim.
 */
export function ProgressSteps({ current, total }: ProgressStepsProps) {
  return (
    <View
      style={styles.row}
      // Sem `accessible`, o rótulo não vira um elemento e o leitor de tela pula a barra.
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Etapa ${current} de ${total}`}
      accessibilityValue={{ min: 1, max: total, now: current }}
    >
      {Array.from({ length: total }, (_, index) => (
        <View key={index} style={styles.segment}>
          {index < current ? (
            <Animated.View
              entering={index === current - 1 ? segmentEntrance : undefined}
              style={styles.fill}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  segment: {
    flex: 1,
    height: sizes.progressSegment,
    borderRadius: radii.pill,
    overflow: 'hidden',
    backgroundColor: colors.track,
  },
  fill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.primary,
    transformOrigin: 'left',
  },
});
