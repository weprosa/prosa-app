import { StyleSheet, View } from 'react-native';

import { borderWidths, colors, radii, sizes, spacing } from '../tokens';
import { Text } from './text';

const DIAMETER = sizes.avatarLg;
const OFFSET = DIAMETER * 0.68;

/** Composição de conexão sem fotos; as iniciais nunca dependem de uma URL. */
export function ConnectionPortraits({
  nickname,
  ownNickname,
}: {
  nickname: string;
  ownNickname?: string;
}) {
  const ownInitial = ownNickname?.trim().charAt(0).toLocaleUpperCase('pt-BR') || 'V';
  const initial = nickname.trim().charAt(0).toLocaleUpperCase('pt-BR');

  return (
    <View style={styles.root}>
      <View
        style={styles.circles}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={[styles.circle, styles.person]}>
          <Text variant="displayItalic" color="primary">
            {initial}
          </Text>
        </View>
        <View style={[styles.circle, styles.self]}>
          <Text variant="display" color="primary">
            {ownInitial}
          </Text>
        </View>
        <View style={[styles.circle, styles.clip]}>
          <View style={[styles.circle, styles.lens]} />
        </View>
        <View style={[styles.circle, styles.outline]} />
        <View style={[styles.circle, styles.outline, styles.right]} />
      </View>
      <View style={styles.names}>
        <Text variant="label" align="center" style={styles.name}>
          Você
        </Text>
        <Text variant="label" align="center" style={styles.name}>
          {nickname}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: DIAMETER + OFFSET, gap: spacing.sm },
  circles: { height: DIAMETER },
  circle: {
    position: 'absolute',
    width: DIAMETER,
    height: DIAMETER,
    borderRadius: radii.pill,
    top: spacing.none,
    left: spacing.none,
    alignItems: 'center',
    justifyContent: 'center',
  },
  self: { backgroundColor: colors.primarySoft },
  person: { left: OFFSET, backgroundColor: colors.surface },
  clip: { left: OFFSET, overflow: 'hidden' },
  lens: { left: -OFFSET, backgroundColor: colors.primary },
  outline: { borderWidth: borderWidths.emphasis, borderColor: colors.text },
  right: { left: OFFSET },
  names: { flexDirection: 'row', gap: spacing.xs },
  name: { flex: 1 },
});
