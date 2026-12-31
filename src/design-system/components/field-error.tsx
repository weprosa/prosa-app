import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet } from 'react-native';

import { colors, sizes, spacing } from '../tokens';
import { Appear } from './motion-primitives';
import { Text } from './text';

/** Padrão interno único para mensagens de erro de campo. */
export function FieldError({ message }: { message: string }) {
  return (
    <Appear style={styles.row}>
      <Ionicons
        name="alert-circle"
        size={sizes.iconSmall}
        color={colors.danger}
        accessible={false}
        importantForAccessibility="no"
      />
      <Text
        variant="bodySmall"
        color="danger"
        accessibilityLiveRegion="polite"
        style={styles.message}
      >
        {message}
      </Text>
    </Appear>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xxs },
  message: { flex: 1 },
});
