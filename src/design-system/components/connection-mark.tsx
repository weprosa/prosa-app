import { StyleSheet, View } from 'react-native';

import { borderWidths, colors, radii, sizes } from '../tokens';

export type ConnectionMarkProps = {
  /** `sm`: dentro de uma conversa. `lg`: estado vazio ou tela de conexão. */
  size?: 'sm' | 'lg';
};

/** Diâmetro de cada círculo; a marca inteira mede 1,5 vez esse valor de largura. */
const diameters = { sm: sizes.connectionMarkSm, lg: sizes.connectionMarkLg } as const;
/** Distância entre os centros, como fração do diâmetro. */
const OFFSET_RATIO = 0.5;

/** Dois círculos entrelaçados, com a interseção preenchida. Sempre decorativo. */
export function ConnectionMark({ size = 'lg' }: ConnectionMarkProps) {
  const diameter = diameters[size];
  const offset = diameter * OFFSET_RATIO;
  const circle = { width: diameter, height: diameter };

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ width: diameter + offset, height: diameter }}
    >
      {/* A lente é o círculo da esquerda recortado pelo da direita; os contornos vêm por cima. */}
      <View style={[styles.circle, styles.clip, circle, { left: offset }]}>
        <View style={[styles.circle, styles.fill, circle, { left: -offset }]} />
      </View>
      <View style={[styles.circle, styles.outline, circle]} />
      <View style={[styles.circle, styles.outline, circle, { left: offset }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { position: 'absolute', top: 0, left: 0, borderRadius: radii.pill },
  clip: { overflow: 'hidden' },
  fill: { backgroundColor: colors.primary },
  outline: { borderWidth: borderWidths.emphasis, borderColor: colors.text },
});
