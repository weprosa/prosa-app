import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Avatar,
  borderWidths,
  Button,
  colors,
  ConnectionMark,
  IconButton,
  Notice,
  Screen,
  showToast,
  sizes,
  spacing,
  Text,
  TextButton,
  TextField,
} from '@/design-system';
import { useMatches } from '@/lib/matches';
import { subscribeRealtime, useRealtimeStatus } from '@/lib/realtime';
import { paramNumber, paramString } from '@/lib/route-params';
import {
  invalidateConversations,
  useChat,
  useConversations,
  useMessages,
  useSendMessage,
  type Message,
} from '@/lib/social';

import { MessageRow, startsDay } from './components/message-row';
import { displayName } from './person';
import { usePolling, useScreenActive } from './use-screen-sync';

const MESSAGE_MAX_LENGTH = 2000;
const MESSAGES_POLLING_MS = 4_000;
/** Antes da primeira mensagem só a lista revela a conversa, no ritmo dela. */
const DISCOVERY_POLLING_MS = 15_000;

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/conversations');
}

function showSendError(error: unknown) {
  showToast({
    tone: 'error',
    title: 'Não deu para enviar',
    message: error instanceof Error ? error.message : 'Tente de novo em instantes.',
  });
}

function useKeyboardVisible() {
  const [visible, setVisible] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setVisible(true),
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/** Match aceito e ainda sem mensagens. */
function FirstMessageInvite() {
  return (
    <ScrollView
      style={styles.grow}
      contentContainerStyle={styles.invite}
      keyboardShouldPersistTaps="handled"
    >
      <ConnectionMark size="sm" />
      <View style={styles.inviteText}>
        <Text variant="headline" align="center" accessibilityRole="header">
          Deu prosa!
        </Text>
        <Text color="textSecondary" align="center">
          {'Vocês dois querem se conhecer.\nQue tal começar uma conversa?'}
        </Text>
      </View>
    </ScrollView>
  );
}

function Composer({ onSend }: { onSend: (text: string) => boolean }) {
  const [draft, setDraft] = useState('');
  const keyboardVisible = useKeyboardVisible();
  const insets = useSafeAreaInsets();
  const text = draft.trim();

  function submit() {
    // Um texto recusado continua no campo para a pessoa corrigir.
    if (text && onSend(text)) setDraft('');
  }

  return (
    <View
      style={[
        styles.composer,
        { paddingBottom: keyboardVisible ? spacing.none : Math.max(insets.bottom, spacing.sm) },
      ]}
    >
      <View style={styles.grow}>
        <TextField
          label="Mensagem"
          variant="pill"
          hideLabel
          placeholder="Mensagem..."
          value={draft}
          onChangeText={setDraft}
          multiline
          maxLength={MESSAGE_MAX_LENGTH}
          textAlignVertical="top"
        />
      </View>
      <IconButton
        variant="primary"
        icon="arrow-forward"
        accessibilityLabel="Enviar mensagem"
        disabled={!text}
        onPress={submit}
      />
    </View>
  );
}

function ChatConversation({ personId, nickname }: { personId: number; nickname: string }) {
  const { conversationId, pendingMessages } = useChat(personId);
  const query = useMessages(conversationId, pendingMessages);
  const { fetchNewer, fetchNextPage } = query;
  const send = useSendMessage(personId);
  const active = useScreenActive();
  const realtimeStatus = useRealtimeStatus();
  const list = useRef<FlatList<Message>>(null);
  const latestFetchNewer = useRef(fetchNewer);
  const insets = useSafeAreaInsets();

  // A fila local continua visível quando a conversa é descoberta e ao carregar o histórico.
  const messages = [...query.messages].reverse();
  const loading = conversationId !== null && query.isPending && messages.length === 0;
  const loadFailed = conversationId !== null && query.isError && messages.length === 0;

  useEffect(() => {
    latestFetchNewer.current = fetchNewer;
  });

  useEffect(() => {
    return subscribeRealtime((event) => {
      if (event.type !== 'resync') return;
      latestFetchNewer.current().catch(() => {
        // A próxima reconexão ou a busca periódica tenta de novo.
      });
    });
  }, []);

  usePolling(
    async () => {
      if (conversationId === null) return invalidateConversations();
      // A carga inicial em andamento já traz as novidades; buscar agora a reiniciaria.
      if (query.isFetching) return;
      return fetchNewer();
    },
    conversationId === null ? DISCOVERY_POLLING_MS : MESSAGES_POLLING_MS,
    active && realtimeStatus !== 'connected',
  );

  function openProfile() {
    router.push({
      pathname: '/person/[id]',
      params: { id: String(personId), nickname, from: 'chat' },
    });
  }

  function sendText(text: string): boolean {
    try {
      send.mutate(text);
    } catch (error) {
      showSendError(error);
      return false;
    }
    list.current?.scrollToOffset({ offset: 0, animated: true });
    return true;
  }

  function retry(message: Message) {
    try {
      send.retry(message);
    } catch (error) {
      showSendError(error);
    }
  }

  async function loadOlder() {
    if (!query.hasNextPage || query.isFetchingNextPage || query.isError) return;
    // Pedir outra página agora cancelaria a atualização em andamento; espera por ela.
    if (query.isFetching) await query.refetch({ cancelRefetch: false });
    await fetchNextPage({ cancelRefetch: false });
  }

  function renderOlderStatus() {
    if (query.isFetchingNextPage) {
      return (
        <View style={styles.older}>
          <ActivityIndicator
            size="small"
            color={colors.textSecondary}
            accessibilityLabel="Carregando mensagens anteriores"
          />
        </View>
      );
    }
    if (conversationId !== null && query.isError) {
      return (
        <View style={styles.older}>
          <Text variant="bodySmall" color="textSecondary" align="center">
            Não deu para carregar todas as mensagens.
          </Text>
          <TextButton
            label="Tentar de novo"
            onPress={() => {
              if (query.isFetchNextPageError) void fetchNextPage();
              else void query.refetch();
            }}
          />
        </View>
      );
    }
    return null;
  }

  function renderMessages() {
    if (loading) {
      return (
        <View style={styles.state}>
          <ActivityIndicator color={colors.link} accessibilityLabel="Carregando mensagens" />
          <Text color="textSecondary">Carregando suas mensagens...</Text>
        </View>
      );
    }
    if (loadFailed) {
      return (
        <View style={styles.state}>
          <Notice message="Não deu para carregar as mensagens. Confira sua conexão e tente de novo." />
          <TextButton
            label={query.isFetching ? 'Tentando de novo...' : 'Tentar de novo'}
            disabled={query.isFetching}
            onPress={() => void query.refetch()}
          />
        </View>
      );
    }
    if (messages.length === 0) return <FirstMessageInvite />;
    return (
      <FlatList
        ref={list}
        inverted
        style={styles.grow}
        data={messages}
        keyExtractor={(item) => item.key}
        renderItem={({ item, index }) => (
          <MessageRow
            message={item}
            nickname={nickname}
            showDay={startsDay(item, messages[index + 1])}
            onRetry={retry}
          />
        )}
        contentContainerStyle={styles.messages}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        // Na lista invertida, o fim é o topo: as mensagens mais antigas.
        onEndReached={() => void loadOlder()}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderOlderStatus() ?? undefined}
      />
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={[styles.content, { paddingTop: insets.top + spacing.xs }]}>
        <View style={styles.header}>
          <IconButton icon="chevron-back" accessibilityLabel="Voltar" onPress={goBack} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ver perfil de ${nickname}`}
            onPress={openProfile}
            style={({ pressed }) => [styles.person, pressed && styles.pressed]}
          >
            <Avatar name={nickname} size="sm" />
            <Text variant="button" numberOfLines={1} style={styles.grow}>
              {nickname}
            </Text>
          </Pressable>
        </View>
        {renderMessages()}
        <Composer onSend={sendText} />
      </View>
    </KeyboardAvoidingView>
  );
}

function ChatUnavailable() {
  // `dismissTo` volta às abas já abertas; `navigate` poderia empilhar outra cópia delas.
  return (
    <Screen>
      <IconButton icon="chevron-back" accessibilityLabel="Voltar" onPress={goBack} />
      <View style={styles.state}>
        <Notice message="Essa conversa não está disponível." />
        <View style={styles.stateAction}>
          <Button label="Voltar às Conversas" onPress={() => router.dismissTo('/conversations')} />
        </View>
      </View>
    </Screen>
  );
}

/**
 * Confere na API antes de dizer que a conversa não existe: o cache pode ser anterior ao match.
 * Se a pessoa aparecer, quem desmonta esta tela é o ChatGate.
 */
function ChatLookup({ personId }: { personId: number }) {
  const { refetch: refetchConversations } = useConversations();
  const { refetch: refetchMatches } = useMatches();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<'checking' | 'failed' | 'missing'>('checking');

  useEffect(() => {
    let current = true;
    void Promise.all([
      refetchConversations({ cancelRefetch: false }),
      refetchMatches({ cancelRefetch: false }),
    ]).then(([conversations, matches]) => {
      if (!current) return;
      const found =
        conversations.data?.some((item) => item.person.id === personId) ||
        (!!conversations.data && matches.data?.some((item) => item.person.id === personId));
      // O cache avisa o ChatGate logo depois; mostrar "não disponível" aqui piscaria.
      if (found) return;
      setResult(conversations.isError || matches.isError ? 'failed' : 'missing');
    });
    return () => {
      current = false;
    };
  }, [attempt, personId, refetchConversations, refetchMatches]);

  if (result === 'missing') return <ChatUnavailable />;
  return (
    <Screen>
      <IconButton icon="chevron-back" accessibilityLabel="Voltar" onPress={goBack} />
      <View style={styles.state}>
        {result === 'checking' ? (
          <>
            <ActivityIndicator color={colors.link} accessibilityLabel="Carregando conversa" />
            <Text color="textSecondary">Carregando sua conversa...</Text>
          </>
        ) : (
          <>
            <Notice message="Não deu para carregar a conversa. Confira sua conexão e tente de novo." />
            <TextButton
              label="Tentar de novo"
              onPress={() => {
                setResult('checking');
                setAttempt(attempt + 1);
              }}
            />
          </>
        )}
      </View>
    </Screen>
  );
}

function ChatGate({ personId, nickname }: { personId: number; nickname?: string }) {
  const chat = useChat(personId);
  const conversations = useConversations();
  const matches = useMatches();
  const match = matches.data?.find((item) => item.person.id === personId);
  // Só com a lista carregada dá para dizer que o match ainda não tem conversa.
  const canChat = chat.conversationId !== null || (!!match && !!conversations.data);

  if (!canChat) return <ChatLookup personId={personId} />;
  return (
    <ChatConversation
      personId={personId}
      nickname={displayName(chat.person?.nickname, match?.person.nickname, nickname)}
    />
  );
}

export function ChatScreen() {
  const params = useLocalSearchParams<{
    personId?: string | string[];
    nickname?: string | string[];
  }>();
  const personId = paramNumber(params.personId);
  if (personId === undefined || !Number.isSafeInteger(personId) || personId <= 0) {
    return <ChatUnavailable />;
  }
  return <ChatGate key={personId} personId={personId} nickname={paramString(params.nickname)} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, width: '100%', maxWidth: sizes.contentMaxWidth, alignSelf: 'center' },
  grow: { flex: 1, minWidth: 0 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: borderWidths.default,
    borderBottomColor: colors.divider,
  },
  person: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
  },
  pressed: { backgroundColor: colors.backgroundPressed },
  messages: { paddingVertical: spacing.sm, flexGrow: 1 },
  older: { alignItems: 'center', paddingHorizontal: spacing.screen, paddingVertical: spacing.sm },
  invite: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.lg,
  },
  inviteText: { gap: spacing.xs },
  state: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  stateAction: { alignSelf: 'stretch' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: borderWidths.default,
    borderTopColor: colors.divider,
  },
});
