import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { borderWidths, colors, radii, sizes, spacing } from '../tokens';
import { Text } from './text';

/** Selo decorativo de intenção durante o arraste do card. */
export function InterestStamp({ intent }: { intent: 'interest' | 'pass' }) {
  return (
    <View style={styles.stamp} accessible={false}>
      <Ionicons
        name={intent === 'interest' ? 'heart' : 'close'}
        size={sizes.fieldIcon}
        color={colors.link}
        accessible={false}
      />
      <Text variant="label" color="link" style={styles.label}>
        {intent === 'interest' ? 'Quero conhecer' : 'Passar'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stamp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: borderWidths.emphasis,
    borderColor: colors.link,
    backgroundColor: colors.background,
  },
  label: { flexShrink: 1 },
});
