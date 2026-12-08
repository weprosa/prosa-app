import type { Conversation, Message, PersonProfile, StartConversationInput } from './types';

/** Demonstração local; nenhum dado fictício é carregado em builds de produção. */
export const SOCIAL_DEMO = __DEV__;

export class SocialUnavailableError extends Error {
  constructor() {
    super('As conversas chegam em breve.');
    this.name = 'SocialUnavailableError';
  }
}

let conversations: Conversation[] = [];
let messages: Message[] = [];
let profiles: PersonProfile[] = [];
let sequence = 0;
let generation = 0;
let fixturesPromise: Promise<void> | undefined;

/** Uso interno dos hooks para descartar callbacks de uma sessão encerrada. */
export function getSocialGeneration(): number {
  return generation;
}

/** O reset público também cancela e remove o cache de consultas. */
export function resetSocialState(): void {
  generation++;
  conversations = [];
  messages = [];
  profiles = [];
  sequence = 0;
  // Não recarrega fixtures depois de sair da conta, nem durante um import pendente.
  fixturesPromise = Promise.resolve();
}

async function prepareStore(): Promise<number> {
  const startedGeneration = generation;
  fixturesPromise ??= SOCIAL_DEMO
    ? import('./mock-data').then((fixtures) => {
        if (startedGeneration !== generation) return;
        conversations = fixtures.MOCK_CONVERSATIONS.map(copyConversation);
        messages = fixtures.MOCK_MESSAGES.map((message) => ({ ...message }));
        profiles = [...fixtures.MOCK_PROFILES];
      })
    : Promise.resolve();
  await fixturesPromise;
  return startedGeneration;
}

function assertSocialGeneration(startedGeneration: number): void {
  if (startedGeneration !== generation) {
    throw new Error('Sua sessão mudou. Abra a conversa de novo para continuar.');
  }
}

function copyConversation(conversation: Conversation): Conversation {
  return {
    ...conversation,
    person: { ...conversation.person },
    lastMessage: { ...conversation.lastMessage },
  };
}

// PROPOSTA: sem rota no back-end
export async function listConversations(): Promise<Conversation[]> {
  assertSocialGeneration(await prepareStore());
  return conversations.map(copyConversation);
}

// PROPOSTA: sem rota no back-end
export async function fetchMessages(conversationId: string): Promise<Message[]> {
  assertSocialGeneration(await prepareStore());
  if (!conversations.some((conversation) => conversation.id === conversationId)) {
    throw new Error('Conversa não encontrada. Volte à lista e tente de novo.');
  }
  return messages
    .filter((message) => message.conversationId === conversationId)
    .map((message) => ({ ...message }));
}

// PROPOSTA: sem rota no back-end
export async function sendMessage(conversationId: string, text: string): Promise<Message> {
  assertSocialGeneration(await prepareStore());
  const conversation = conversations.find((item) => item.id === conversationId);
  if (!conversation) throw new Error('Conversa não encontrada. Volte à lista e tente de novo.');
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Escreva uma mensagem antes de enviar.');
  const message: Message = {
    id: `message-${++sequence}`,
    conversationId,
    text: trimmed,
    sentAt: new Date().toISOString(),
    fromMe: true,
    status: 'sent',
  };
  messages.push(message);
  conversation.lastMessage = { text: message.text, sentAt: message.sentAt, fromMe: true };
  conversation.unreadCount = 0;
  conversations = [conversation, ...conversations.filter((item) => item.id !== conversationId)];
  return { ...message };
}

// PROPOSTA: sem rota no back-end
export async function fetchPersonProfile(personId: number): Promise<PersonProfile | null> {
  assertSocialGeneration(await prepareStore());
  const profile = profiles.find((item) => item.id === personId);
  return profile ? { ...profile, basics: profile.basics.map((basic) => ({ ...basic })) } : null;
}

// PROPOSTA: sem rota no back-end
export async function startConversation({
  personId,
  nickname,
  age,
  city,
}: StartConversationInput): Promise<string> {
  if (!SOCIAL_DEMO) throw new SocialUnavailableError();
  assertSocialGeneration(await prepareStore());
  if (!Number.isInteger(personId) || !nickname.trim())
    throw new Error('Não deu para abrir a conversa. Confira o perfil e tente de novo.');
  const existing = conversations.find((conversation) => conversation.person.id === personId);
  if (existing) {
    if (age !== undefined) existing.person.age = age;
    if (city !== undefined) existing.person.city = city;
    return existing.id;
  }
  const id = `conversation-${++sequence}`;
  conversations.unshift({
    id,
    person: { id: personId, nickname: nickname.trim(), age, city, photoUrl: null, online: false },
    lastMessage: { text: '', sentAt: new Date().toISOString(), fromMe: true },
    unreadCount: 0,
  });
  return id;
}

// PROPOSTA: sem rota no back-end. A leitura persiste só na sessão em memória.
export async function markConversationRead(conversationId: string): Promise<void> {
  assertSocialGeneration(await prepareStore());
  const conversation = conversations.find((item) => item.id === conversationId);
  if (!conversation) throw new Error('Conversa não encontrada. Volte à lista e tente de novo.');
  conversation.unreadCount = 0;
  for (const message of messages) {
    if (message.conversationId === conversationId && !message.fromMe) message.status = 'read';
  }
}
