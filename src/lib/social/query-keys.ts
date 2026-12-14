export const socialQueryKeys = {
  all: ['social'] as const,
  conversations: ['social', 'conversations'] as const,
  messages: (conversationId: number | null) => ['social', 'messages', conversationId] as const,
  chat: (personId: number) => ['social', 'chat', personId] as const,
};
