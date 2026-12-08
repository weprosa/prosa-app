import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';

import {
  Avatar,
  Badge,
  colors,
  IconButton,
  Notice,
  Screen,
  showToast,
  sizes,
  spacing,
  Text,
  TextButton,
  TextField,
  borderWidths,
} from '@/design-system';
import { formatListTime } from '@/lib/format';
import { useConversations, type Conversation } from '@/lib/social';

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

function ConversationRow({ conversation }: { conversation: Conversation }) {
  const unread = conversation.unreadCount > 0;
  const time = formatListTime(conversation.lastMessage.sentAt);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${conversation.person.nickname}${unread ? ', conversa não lida' : ''}. ${conversation.lastMessage.fromMe ? 'Você: ' : ''}${conversation.lastMessage.text}. ${time}`}
      onPress={() => router.push(`/chat/${conversation.id}`)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={conversation.person.nickname} uri={conversation.person.photoUrl} />
      <View style={styles.preview}>
        <View style={styles.line}>
          <Text variant="button" numberOfLines={1} style={styles.grow}>
            {conversation.person.nickname}
          </Text>
          <Text variant={unread ? 'label' : 'bodySmall'} color={unread ? 'link' : 'textSecondary'}>
            {time}
          </Text>
        </View>
        <View style={styles.line}>
          <Text
            variant={unread ? 'link' : 'bodySmall'}
            color={unread ? 'text' : 'textSecondary'}
            numberOfLines={1}
            ellipsizeMode="tail"
            style={styles.grow}
          >
            {conversation.lastMessage.fromMe && conversation.lastMessage.text ? 'Você: ' : ''}
            {conversation.lastMessage.text || 'Comece a conversa.'}
          </Text>
          {unread ? (
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <Badge dot />
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export function ConversationsScreen() {
  const query = useConversations();
  const [searchVisible, setSearchVisible] = useState(false);
  const [search, setSearch] = useState('');
  const conversations = query.data ?? [];
  const filtered = conversations.filter((item) =>
    normalize(item.person.nickname).includes(normalize(search.trim())),
  );
  return (
    <Screen bottomInset={false}>
      <View style={styles.header}>
        <Text variant="title" accessibilityRole="header" style={styles.grow}>
          Conversas
        </Text>
        <IconButton
          icon="search-outline"
          variant="surface"
          accessibilityLabel={searchVisible ? 'Fechar busca' : 'Buscar conversa'}
          accessibilityState={{ expanded: searchVisible }}
          onPress={() => {
            setSearchVisible(!searchVisible);
            setSearch('');
          }}
        />
        <IconButton
          icon="notifications-outline"
          variant="surface"
          accessibilityLabel="Notificações"
          onPress={() => showToast({ title: 'As notificações chegam em breve.', tone: 'info' })}
        />
      </View>
      {searchVisible ? (
        <View style={styles.search}>
          <TextField
            label="Buscar por apelido"
            placeholder="Buscar conversa..."
            value={search}
            onChangeText={setSearch}
            autoFocus
            autoCorrect={false}
            returnKeyType="search"
          />
        </View>
      ) : null}
      {query.isPending ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.link} accessibilityLabel="Carregando conversas" />
          <Text color="textSecondary">Carregando suas conversas...</Text>
        </View>
      ) : query.isError && !query.data ? (
        <View style={styles.state}>
          <Notice message="Não deu para carregar suas conversas. Tente de novo." />
          <TextButton label="Tentar de novo" onPress={() => void query.refetch()} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ConversationRow conversation={item} />}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={filtered.length ? undefined : styles.emptyList}
          ListEmptyComponent={
            <View style={styles.state}>
              <Text color="textSecondary" align="center">
                {search.trim()
                  ? 'Nenhuma conversa com esse apelido. Tente outro nome.'
                  : 'Quando você começar uma conversa, ela aparece aqui.'}
              </Text>
              {search.trim() ? (
                <TextButton label="Limpar busca" onPress={() => setSearch('')} />
              ) : (
                <TextButton label="Ir para o início" onPress={() => router.push('/home')} />
              )}
            </View>
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingBottom: spacing.md,
    flexWrap: 'wrap',
  },
  search: { paddingBottom: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    minHeight: sizes.touchTarget,
  },
  preview: { flex: 1, minWidth: 0, gap: spacing.xxs },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  separator: {
    marginLeft: sizes.avatarMd + spacing.md,
    height: borderWidths.default,
    backgroundColor: colors.divider,
  },
  pressed: { backgroundColor: colors.backgroundPressed },
  state: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  emptyList: { flexGrow: 1 },
});
