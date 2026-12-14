import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Avatar, colors, SectionHeader, sizes, spacing, Text } from '@/design-system';
import type { MatchRequest } from '@/lib/matches';

import { displayName, openChat } from '../person';

function ConnectionItem({ person }: { person: MatchRequest['person'] }) {
  const name = displayName(person.nickname);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Começar uma conversa com ${name}`}
      onPress={() => openChat(person)}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <Avatar name={person.nickname} />
      <Text variant="bodySmall" align="center" numberOfLines={1} style={styles.name}>
        {name}
      </Text>
    </Pressable>
  );
}

/** Matches aceitos que ainda não têm conversa. */
export function NewConnections({ connections }: { connections: MatchRequest[] }) {
  return (
    <View style={styles.section}>
      <SectionHeader title="Novas conexões" />
      <FlatList
        horizontal
        data={connections}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <ConnectionItem person={item.person} />}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.strip}
        contentContainerStyle={styles.stripContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm, paddingBottom: spacing.md },
  // A faixa rola até a borda da tela, mas começa alinhada ao conteúdo.
  strip: { marginHorizontal: -spacing.screen },
  stripContent: { paddingHorizontal: spacing.screen, gap: spacing.sm },
  item: { width: sizes.avatarMd + spacing.md, alignItems: 'center', gap: spacing.xs },
  name: { width: '100%' },
  pressed: { backgroundColor: colors.backgroundPressed },
});
