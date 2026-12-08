import { StyleSheet, View } from 'react-native';

import { spacing } from '../tokens';
import { Text } from './text';
import { TextButton } from './text-button';

export type SectionHeaderProps = {
  title: string;
  action?: { label?: string; onPress: () => void; accessibilityLabel?: string; disabled?: boolean };
};

export function SectionHeader({ title, action }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <Text variant="eyebrow" color="textSecondary" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {action ? (
        <TextButton
          label={action.label ?? 'Editar'}
          icon="pencil-outline"
          color="link"
          onPress={action.onPress}
          accessibilityLabel={
            action.accessibilityLabel ??
            `${action.label ?? 'Editar'} ${title.toLocaleLowerCase('pt-BR')}`
          }
          disabled={action.disabled}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  title: { flexShrink: 1 },
});
