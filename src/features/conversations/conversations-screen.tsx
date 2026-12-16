import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';

import {
  Avatar,
  borderWidths,
  Button,
  colors,
  ConnectionMark,
  IconButton,
  Notice,
  Screen,
  sizes,
  spacing,
  Text,
  TextButton,
  TextField,
} from '@/design-system';
import { formatListTime } from '@/lib/format';
import { useMatches } from '@/lib/matches';
import { useRealtimeStatus } from '@/lib/realtime';
import { useConversations, type Conversation } from '@/lib/social';

import { NewConnections } from './components/new-connections';
import { displayName, openChat } from './person';
import { usePolling, useScreenActive } from './use-screen-sync';

const LIST_POLLING_MS = 15_000;

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('pt-BR');
}

function ConversationRow({ conversation }: { conversation: Conversation }) {
  const { person, lastMessage } = conversation;
  const name = displayName(person.nickname);
  const time = lastMessage ? formatListTime(lastMessage.sentAt) : '';
  const preview = lastMessage
    ? `${lastMessage.fromMe ? 'Você: ' : ''}${lastMessage.text}`
    : 'Comece a conversa.';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${preview}${time ? `. ${time}` : ''}`}
      onPress={() => openChat(person)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={person.nickname} />
      <View style={styles.preview}>
        <View style={styles.line}>
          <Text variant="button" numberOfLines={1} style={styles.grow}>
            {name}
          </Text>
          <Text variant="bodySmall" color="textSecondary">
            {time}
          </Text>
        </View>
        <Text variant="bodySmall" color="textSecondary" numberOfLines={1}>
          {preview}
        </Text>
      </View>
    </Pressable>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

function NoConnections() {
  return (
    <View style={styles.state}>
      <ConnectionMark size="lg" />
      <View style={styles.stateText}>
        <Text variant="headline" align="center" accessibilityRole="header">
          Toda boa prosa começa com uma conexão.
        </Text>
        <Text color="textSecondary" align="center">
          Conheça pessoas que combinam com você.
        </Text>
      </View>
      <View style={styles.stateAction}>
        <Button label="Conhecer pessoas" onPress={() => router.navigate('/home')} />
      </View>
    </View>
  );
}

export function ConversationsScreen() {
  const conversationsQuery = useConversations();
  const matchesQuery = useMatches();
  const { refetch: refetchConversations } = conversationsQuery;
  const { refetch: refetchMatches } = matchesQuery;
  const active = useScreenActive();
  const realtimeStatus = useRealtimeStatus();
  const [searchVisible, setSearchVisible] = useState(false);
  const [search, setSearch] = useState('');

  // Aproveita uma busca em andamento, inclusive a da montagem, em vez de repeti-la.
  function refresh() {
    return Promise.all([
      refetchConversations({ cancelRefetch: false }),
      refetchMatches({ cancelRefetch: false }),
    ]);
  }

  useEffect(() => {
    if (!active) return;
    void refetchConversations({ cancelRefetch: false });
    void refetchMatches({ cancelRefetch: false });
  }, [active, refetchConversations, refetchMatches]);

  usePolling(refresh, LIST_POLLING_MS, active && realtimeStatus !== 'connected');

  const conversations = conversationsQuery.data ?? [];
  const peopleWithConversation = new Set(conversations.map((item) => item.person.id));
  const connections = (matchesQuery.data ?? []).filter(
    (match) => !peopleWithConversation.has(match.person.id),
  );
  const term = normalize(search.trim());
  const matchesSearch = (item: { person: { nickname: string } }) =>
    normalize(displayName(item.person.nickname)).includes(term);
  const visibleConversations = conversations.filter(matchesSearch);
  const visibleConnections = connections.filter(matchesSearch);

  const loading = conversationsQuery.isPending || matchesQuery.isPending;
  const matchesFailed = matchesQuery.isError && !matchesQuery.data;
  // Sem os matches não dá para afirmar que a pessoa não tem conexões.
  const failed =
    (conversationsQuery.isError && !conversationsQuery.data) ||
    (matchesFailed && conversations.length === 0);
  const retrying = conversationsQuery.isFetching || matchesQuery.isFetching;
  const isEmpty = conversations.length === 0 && connections.length === 0;

  function renderContent() {
    if (loading) {
      return (
        <View style={styles.state}>
          <ActivityIndicator color={colors.link} accessibilityLabel="Carregando conversas" />
          <Text color="textSecondary">Carregando suas conversas...</Text>
        </View>
      );
    }
    if (failed) {
      return (
        <View style={styles.state}>
          <Notice message="Não deu para carregar suas conversas. Confira sua conexão e tente de novo." />
          <TextButton
            label={retrying ? 'Tentando de novo...' : 'Tentar de novo'}
            disabled={retrying}
            onPress={() => void refresh()}
          />
        </View>
      );
    }
    if (isEmpty) return <NoConnections />;

    return (
      <FlatList
        style={styles.list}
        data={visibleConversations}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <ConversationRow conversation={item} />}
        ItemSeparatorComponent={Separator}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            {matchesFailed ? (
              <View style={styles.headerNotice}>
                <Notice message="Não deu para carregar suas novas conexões." />
                <TextButton
                  label={matchesQuery.isFetching ? 'Tentando de novo...' : 'Tentar de novo'}
                  disabled={matchesQuery.isFetching}
                  onPress={() => void refetchMatches()}
                />
              </View>
            ) : null}
            {visibleConnections.length > 0 ? (
              <NewConnections connections={visibleConnections} />
            ) : null}
          </>
        }
        ListEmptyComponent={
          term ? (
            visibleConnections.length === 0 ? (
              <View style={styles.state}>
                <Text color="textSecondary" align="center">
                  Ninguém com esse apelido por aqui. Tente outro nome.
                </Text>
                <TextButton label="Limpar busca" onPress={() => setSearch('')} />
              </View>
            ) : undefined
          ) : (
            <View style={styles.state}>
              <Text color="textSecondary" align="center">
                Escolha uma conexão e comece a primeira conversa.
              </Text>
            </View>
          )
        }
      />
    );
  }

  return (
    <Screen bottomInset={false}>
      <View style={styles.header}>
        <Text variant="title" accessibilityRole="header" style={styles.grow}>
          Conversas
        </Text>
        <IconButton
          icon={searchVisible ? 'close' : 'search-outline'}
          variant="surface"
          accessibilityLabel={searchVisible ? 'Fechar busca' : 'Buscar por apelido'}
          accessibilityState={{ expanded: searchVisible }}
          onPress={() => {
            setSearchVisible(!searchVisible);
            setSearch('');
          }}
        />
      </View>
      {searchVisible ? (
        <View style={styles.search}>
          <TextField
            label="Buscar por apelido"
            placeholder="Digite um apelido..."
            value={search}
            onChangeText={setSearch}
            autoFocus
            autoCorrect={false}
            returnKeyType="search"
          />
        </View>
      ) : null}
      {renderContent()}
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
  },
  search: { paddingBottom: spacing.md },
  // A lista ocupa a margem da tela para a faixa de conexões rolar até a borda.
  list: { flex: 1, marginHorizontal: -spacing.screen },
  listContent: { flexGrow: 1, paddingHorizontal: spacing.screen },
  headerNotice: { paddingBottom: spacing.md },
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
    gap: spacing.lg,
    paddingVertical: spacing.lg,
  },
  stateText: { gap: spacing.xs },
  stateAction: { alignSelf: 'stretch' },
});
