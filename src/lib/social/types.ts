import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

export type Person = { id: number; nickname: string };

export type ApiChatMessage = {
  id: number;
  conversation_id: number;
  sender_id: number;
  client_message_id: string;
  body: string;
  created_at: string;
};

export type Message = {
  key: string;
  id: number | null;
  clientMessageId: string;
  conversationId: number | null;
  text: string;
  sentAt: string;
  fromMe: boolean;
  status: 'sending' | 'sent' | 'failed';
  failureReason?: 'network' | 'rate-limit' | 'unavailable';
};

export type Conversation = {
  id: number;
  person: Person;
  lastMessage: { text: string; sentAt: string; fromMe: boolean } | null;
};

export type MessagesPage = {
  messages: Message[];
  nextCursor: string | null;
  /** Maior ID recebido por busca HTTP, sem contar envio ou tempo real. */
  httpSyncCursor?: number;
};
export type SendMessageInput = { recipientId: number; text: string; clientMessageId: string };

export type BasicType =
  | 'relationship_intention'
  | 'target_child_situation'
  | 'alcohol_frequency'
  | 'smoking_frequency'
  | 'religion_importance';

export type Basic = {
  type: BasicType;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
};

export type MyPhoto = { id: string; uri: string | null };
