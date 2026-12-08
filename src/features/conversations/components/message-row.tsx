import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { colors, radii, sizes, spacing, Text } from '@/design-system';
import { formatMessageTime } from '@/lib/format';
import type { Message } from '@/lib/social';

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

export function MessageRow({
  message,
  nickname,
  showDay,
}: {
  message: Message;
  nickname: string;
  showDay: boolean;
}) {
  return (
    <View style={styles.row}>
      {showDay ? (
        <View style={styles.day}>
          <Text variant="label" color="textSecondary">
            {messageDayLabel(message.sentAt)}
          </Text>
        </View>
      ) : null}
      <View
        style={[styles.message, message.fromMe ? styles.sent : styles.received]}
        accessible
        accessibilityLabel={`${message.fromMe ? 'Você' : nickname}: ${message.text}. ${formatMessageTime(message.sentAt)}${message.fromMe && message.status === 'read' ? ', lida' : ''}`}
      >
        <View style={[styles.bubble, message.fromMe ? styles.outgoing : styles.incoming]}>
          <Text color={message.fromMe ? 'textOnPrimary' : 'text'}>{message.text}</Text>
        </View>
        <View style={[styles.time, message.fromMe && styles.sentTime]}>
          <Text variant="caption" color="textSecondary">
            {formatMessageTime(message.sentAt)}
          </Text>
          {message.fromMe && message.status === 'read' ? (
            <Ionicons
              name="checkmark-done"
              size={sizes.iconSmall}
              color={colors.textSecondary}
              accessible={false}
            />
          ) : null}
        </View>
      </View>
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
  sent: { alignSelf: 'flex-end' },
  received: { alignSelf: 'flex-start' },
  bubble: { padding: spacing.md, borderRadius: radii.bubble },
  incoming: { backgroundColor: colors.bubbleIncoming, borderBottomLeftRadius: radii.none },
  outgoing: { backgroundColor: colors.bubbleOutgoing, borderBottomRightRadius: radii.none },
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.xs,
  },
  sentTime: { justifyContent: 'flex-end' },
});
