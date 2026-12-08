import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Avatar,
  borderWidths,
  colors,
  IconButton,
  Notice,
  radii,
  Screen,
  showToast,
  sizes,
  spacing,
  Text,
  TextButton,
  TextField,
} from '@/design-system';
import { paramString } from '@/lib/route-params';
import {
  useConversations,
  useMarkConversationRead,
  useMessages,
  useSendMessage,
  type Conversation,
  type Message,
} from '@/lib/social';

import { MessageRow, startsDay } from './components/message-row';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/conversations');
}

function ChatConversation({ conversation }: { conversation: Conversation }) {
  const { person, id } = conversation;
  const query = useMessages(id);
  const send = useSendMessage(id);
  const { mutate: markRead, isError: readFailed } = useMarkConversationRead();
  const [draft, setDraft] = useState('');
  const [failedMessage, setFailedMessage] = useState<string>();
  const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
  const list = useRef<FlatList<Message>>(null);
  const insets = useSafeAreaInsets();
  const messages = [...(query.data ?? [])].reverse();

  useEffect(() => {
    markRead(id);
  }, [id, markRead]);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardVisible(true),
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  function openProfile() {
    router.push({
      pathname: '/person/[id]',
      params: {
        id: String(person.id),
        nickname: person.nickname,
        from: 'chat',
        ...(person.age != null ? { age: String(person.age) } : {}),
        ...(person.city != null ? { city: person.city } : {}),
      },
    });
  }

  async function sendText(text: string) {
    setFailedMessage(undefined);
    try {
      await send.mutateAsync(text);
      list.current?.scrollToOffset({ offset: 0, animated: true });
    } catch {
      setFailedMessage(text);
    }
  }

  function submit() {
    const text = draft.trim();
    if (!text || send.isPending) return;
    setDraft('');
    void sendText(text);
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
            accessibilityLabel={`Ver perfil de ${person.nickname}${person.online ? ', online' : ''}`}
            onPress={openProfile}
            style={({ pressed }) => [styles.person, pressed && styles.pressed]}
          >
            <Avatar name={person.nickname} uri={person.photoUrl} size="sm" />
            <View style={styles.grow}>
              <Text variant="button" numberOfLines={1}>
                {person.nickname}
              </Text>
              {person.online ? (
                <View style={styles.presence}>
                  <View style={styles.onlineDot} accessible={false} />
                  <Text variant="bodySmall" color="textSecondary">
                    Online
                  </Text>
                </View>
              ) : null}
            </View>
          </Pressable>
          <IconButton
            icon="ellipsis-horizontal"
            accessibilityLabel="Mais opções da conversa"
            onPress={() =>
              Alert.alert(person.nickname, undefined, [
                { text: 'Ver perfil', onPress: openProfile },
                { text: 'Cancelar', style: 'cancel' },
              ])
            }
          />
        </View>
        {failedMessage ? (
          <View style={styles.feedback}>
            <Notice message="Não deu para enviar sua mensagem. Tente de novo." />
            <TextButton
              label="Reenviar mensagem"
              disabled={send.isPending}
              onPress={() => void sendText(failedMessage)}
            />
          </View>
        ) : null}
        {readFailed ? (
          <View style={styles.feedback}>
            <Notice message="Não deu para marcar como lida." />
            <TextButton label="Tentar de novo" onPress={() => markRead(id)} />
          </View>
        ) : null}
        {query.isPending ? (
          <View style={styles.state}>
            <ActivityIndicator color={colors.link} accessibilityLabel="Carregando mensagens" />
            <Text color="textSecondary">Carregando suas mensagens...</Text>
          </View>
        ) : query.isError && !query.data ? (
          <View style={styles.state}>
            <Notice message="Não deu para carregar as mensagens. Tente de novo." />
            <TextButton label="Tentar de novo" onPress={() => void query.refetch()} />
          </View>
        ) : (
          <>
            <FlatList
              ref={list}
              inverted
              style={styles.grow}
              data={messages}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <MessageRow
                  message={item}
                  nickname={person.nickname}
                  showDay={startsDay(item, messages[index + 1])}
                />
              )}
              contentContainerStyle={styles.messages}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              ListEmptyComponent={
                <View style={styles.emptyMessages}>
                  <Text color="textSecondary" align="center">
                    A conversa começa com você. Que tal dizer oi?
                  </Text>
                </View>
              }
            />
            <View
              style={[
                styles.composer,
                {
                  paddingBottom: keyboardVisible
                    ? spacing.none
                    : Math.max(insets.bottom, spacing.sm),
                },
              ]}
            >
              <IconButton
                icon="camera-outline"
                accessibilityLabel="Enviar foto"
                onPress={() =>
                  showToast({ title: 'O envio de fotos chega em breve.', tone: 'info' })
                }
              />
              <View style={styles.grow}>
                <TextField
                  label="Mensagem"
                  variant="pill"
                  hideLabel
                  placeholder="Mensagem..."
                  value={draft}
                  onChangeText={setDraft}
                  multiline
                  maxLength={2000}
                  textAlignVertical="top"
                />
              </View>
              <IconButton
                variant="primary"
                icon="arrow-forward"
                accessibilityLabel="Enviar mensagem"
                disabled={!draft.trim() || send.isPending}
                onPress={submit}
              />
            </View>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

export function ChatScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = paramString(params.id) ?? '';
  const query = useConversations();
  const conversation = query.data?.find((item) => item.id === id);
  if (conversation) return <ChatConversation key={id} conversation={conversation} />;
  return (
    <Screen>
      <IconButton icon="chevron-back" accessibilityLabel="Voltar" onPress={goBack} />
      <View style={styles.state}>
        {query.isPending ? (
          <>
            <ActivityIndicator color={colors.link} accessibilityLabel="Carregando conversa" />
            <Text color="textSecondary">Carregando sua conversa...</Text>
          </>
        ) : query.isError && !query.data ? (
          <>
            <Notice message="Não deu para carregar a conversa. Tente de novo." />
            <TextButton label="Tentar de novo" onPress={() => void query.refetch()} />
          </>
        ) : (
          <>
            <Text variant="heading" align="center">
              Conversa não encontrada
            </Text>
            <Text color="textSecondary" align="center">
              Volte à lista para continuar suas conversas.
            </Text>
            <TextButton label="Voltar" onPress={goBack} />
          </>
        )}
      </View>
    </Screen>
  );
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
  presence: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  onlineDot: {
    width: sizes.badgeDot,
    height: sizes.badgeDot,
    borderRadius: radii.pill,
    backgroundColor: colors.online,
  },
  messages: { paddingVertical: spacing.sm, flexGrow: 1 },
  emptyMessages: {
    transform: [{ scaleY: -1 }],
    padding: spacing.lg,
    flex: 1,
    justifyContent: 'center',
  },
  state: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  feedback: { paddingHorizontal: spacing.md, paddingTop: spacing.xs },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: borderWidths.default,
    borderTopColor: colors.divider,
  },
});
