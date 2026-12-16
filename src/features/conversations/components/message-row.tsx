import { Pressable, StyleSheet, View } from 'react-native';

import { colors, motion, radii, sizes, spacing, Text } from '@/design-system';
import { formatMessageTime } from '@/lib/format';
import type { Message } from '@/lib/social';

const FAILURE_TEXT = {
  network: 'Não enviada. Toque para tentar de novo.',
  'rate-limit': 'Não enviada. Espere um pouco e toque para tentar de novo.',
  unavailable: 'Não enviada. Essa conversa não está mais disponível.',
};

function localDay(iso: string) {
  const date = new Date(iso);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

export function startsDay(message: Message, older?: Message) {
  return !older || localDay(message.sentAt) !== localDay(older.sentAt);
}

export function messageDayLabel(iso: string, now = new Date()) {
  const daysAgo = Math.round((localDay(now.toISOString()) - localDay(iso)) / 86_400_000);
  if (daysAgo === 0) return 'Hoje';
  if (daysAgo === 1) return 'Ontem';
  return new Date(iso).toLocaleDateString('pt-BR');
}

function Bubble({ message }: { message: Message }) {
  return (
    <View style={[styles.bubble, message.fromMe ? styles.outgoing : styles.incoming]}>
      <Text color={message.fromMe ? 'textOnPrimary' : 'text'}>{message.text}</Text>
    </View>
  );
}

export function MessageRow({
  message,
  nickname,
  showDay,
  onRetry,
}: {
  message: Message;
  nickname: string;
  showDay: boolean;
  onRetry: (message: Message) => void;
}) {
  const failed = message.status === 'failed';
  const retryable = failed && message.failureReason !== 'unavailable';
  const statusText = failed
    ? FAILURE_TEXT[message.failureReason ?? 'network']
    : message.status === 'sending'
      ? 'Enviando...'
      : formatMessageTime(message.sentAt);
  const content = (
    <>
      <Bubble message={message} />
      <Text
        variant="caption"
        color={failed ? 'danger' : 'textSecondary'}
        align={message.fromMe ? 'right' : 'left'}
        style={styles.status}
      >
        {statusText}
      </Text>
    </>
  );
  return (
    <View style={styles.row}>
      {showDay ? (
        <View style={styles.day}>
          <Text variant="label" color="textSecondary">
            {messageDayLabel(message.sentAt)}
          </Text>
        </View>
      ) : null}
      {retryable ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Você: ${message.text}. ${statusText}`}
          onPress={() => onRetry(message)}
          style={({ pressed }) => [
            styles.message,
            styles.sent,
            styles.failed,
            pressed && styles.pressed,
          ]}
        >
          {content}
        </Pressable>
      ) : (
        <View
          style={[styles.message, message.fromMe ? styles.sent : styles.received]}
          accessible
          accessibilityLabel={`${message.fromMe ? 'Você' : nickname}: ${message.text}. ${statusText}`}
        >
          {content}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { marginHorizontal: spacing.screen, paddingBottom: spacing.md },
  day: {
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginVertical: spacing.md,
  },
  message: { maxWidth: sizes.bubbleMaxWidth, gap: spacing.xxs },
  sent: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  received: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  failed: { minHeight: sizes.touchTarget },
  pressed: { opacity: motion.pressOpacity },
  bubble: { padding: spacing.md, borderRadius: radii.bubble },
  incoming: { backgroundColor: colors.bubbleIncoming, borderBottomLeftRadius: radii.none },
  outgoing: { backgroundColor: colors.bubbleOutgoing, borderBottomRightRadius: radii.none },
  status: { paddingHorizontal: spacing.xs },
});
