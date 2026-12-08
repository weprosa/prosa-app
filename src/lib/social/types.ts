import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

/** IDs de perfil são numéricos, como nas sugestões reais. */
export type Person = {
  id: number;
  nickname: string;
  age?: number | null;
  city?: string | null;
  photoUrl: string | null;
  online: boolean;
};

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

export type PersonProfile = {
  id: number;
  nickname: string;
  age: number;
  city: string | null;
  photoUrl: string | null;
  matched: boolean;
  connectionPoint: string | null;
  about: string | null;
  basics: Basic[];
};

export type Conversation = {
  id: string;
  person: Person;
  lastMessage: { text: string; sentAt: string; fromMe: boolean };
  unreadCount: number;
};

export type Message = {
  id: string;
  conversationId: string;
  text: string;
  sentAt: string;
  fromMe: boolean;
  status: 'sent' | 'read';
};

export type MyPhoto = { id: string; uri: string | null };
export type StartConversationInput = {
  personId: number;
  nickname: string;
  age?: number | null;
  city?: string | null;
};
