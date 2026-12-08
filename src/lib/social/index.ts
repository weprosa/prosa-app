export type {
  Basic,
  BasicType,
  Conversation,
  Message,
  MyPhoto,
  Person,
  PersonProfile,
  StartConversationInput,
} from './types';
export { basicsFromPreferences, type BasicPreferences } from './basics';
export {
  SOCIAL_DEMO,
  SocialUnavailableError,
  listConversations,
  markConversationRead,
  fetchMessages,
  sendMessage,
  fetchPersonProfile,
  startConversation,
} from './social-service';
export {
  type SendMessageContext,
  socialQueryKeys,
  resetSocialStore,
  useConversations,
  useMarkConversationRead,
  useMessages,
  useSendMessage,
  usePersonProfile,
  useStartConversation,
} from './queries';
