import { StyleSheet, View } from 'react-native';

import { spacing } from '../tokens';
import { Tag, type TagProps } from './tag';

export type TagListItem = TagProps & { type: string };
export type TagListProps = { items: readonly TagListItem[] };

/** Grupo pequeno de metadados, com identidade estável pelo tipo do atributo. */
export function TagList({ items }: TagListProps) {
  return (
    <View style={styles.row}>
      {items.map((item) => (
        <Tag key={item.type} label={item.label} icon={item.icon} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
