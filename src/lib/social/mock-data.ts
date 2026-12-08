import { basicsFromPreferences } from './basics';
import type { Conversation, Message, Person, PersonProfile } from './types';

// IDs negativos reservados às fixtures: sugestões reais não viram perfis fictícios.
export const MOCK_PEOPLE: readonly Person[] = [
  { id: -1, nickname: 'Marina', age: 29, city: 'São Paulo', photoUrl: null, online: true },
  { id: -2, nickname: 'Lia', photoUrl: null, online: false },
  { id: -3, nickname: 'Bia', photoUrl: null, online: false },
  { id: -4, nickname: 'Camila', photoUrl: null, online: false },
  { id: -5, nickname: 'Júlia', photoUrl: null, online: false },
  { id: -6, nickname: 'Renata', photoUrl: null, online: false },
];

// Datas relativas ao dia de abertura, mantendo as horas do Figma no fuso local.
function atTime(hour: number, minute: number, daysAgo = 0): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export const MOCK_MESSAGES: readonly Message[] = [
  {
    id: 'marina-1',
    conversationId: 'marina',
    text: 'Oi! Li o que você escreveu sobre o café sem despertador. Me senti meio em casa.',
    sentAt: atTime(21, 2),
    fromMe: false,
    status: 'read',
  },
  {
    id: 'marina-2',
    conversationId: 'marina',
    text: 'Haha, é o melhor jeito de começar o dia. Você também é do time do café coado?',
    sentAt: atTime(21, 5),
    fromMe: true,
    status: 'read',
  },
  {
    id: 'marina-3',
    conversationId: 'marina',
    text: 'Sou! E de feira cedo no domingo. Você falou de cozinhar pros amigos, qual é o seu prato?',
    sentAt: atTime(21, 9),
    fromMe: false,
    status: 'read',
  },
  {
    id: 'marina-4',
    conversationId: 'marina',
    text: 'Um risoto de cogumelos que demora uma eternidade. Mas vale a pena',
    sentAt: atTime(21, 14),
    fromMe: true,
    status: 'read',
  },
  {
    id: 'marina-5',
    conversationId: 'marina',
    text: 'Se você fosse cozinhar pra alguém que acabou de conhecer, o que faria?',
    sentAt: atTime(21, 42),
    fromMe: false,
    status: 'sent',
  },
  // Os demais previews estão truncados na referência; preservados sem inventar continuação.
  {
    id: 'lia-1',
    conversationId: 'lia',
    text: 'Haha, também acho que domingo se...',
    sentAt: atTime(20, 15),
    fromMe: false,
    status: 'sent',
  },
  {
    id: 'bia-1',
    conversationId: 'bia',
    text: 'Um que eu reli três vezes: Cem Anos...',
    sentAt: atTime(19, 30),
    fromMe: false,
    status: 'sent',
  },
  {
    id: 'camila-1',
    conversationId: 'camila',
    text: 'Adorei o que você escreveu sobre a sua...',
    sentAt: atTime(18, 0, 1),
    fromMe: false,
    status: 'read',
  },
  {
    id: 'julia-1',
    conversationId: 'julia',
    text: 'Bora marcar aquele café então?',
    sentAt: atTime(17, 0, 2),
    fromMe: true,
    status: 'read',
  },
  {
    id: 'renata-1',
    conversationId: 'renata',
    text: 'Também saí de um emprego estável pra...',
    sentAt: atTime(16, 0, 3),
    fromMe: false,
    status: 'read',
  },
];

const conversationIds = ['marina', 'lia', 'bia', 'camila', 'julia', 'renata'];
export const MOCK_CONVERSATIONS: readonly Conversation[] = MOCK_PEOPLE.map((person, index) => {
  const id = conversationIds[index];
  const message = MOCK_MESSAGES.filter((item) => item.conversationId === id).at(-1)!;
  return {
    id,
    person: { ...person },
    lastMessage: { text: message.text, sentAt: message.sentAt, fromMe: message.fromMe },
    unreadCount: index < 3 ? 1 : 0,
  };
});

export const MOCK_PROFILES: readonly PersonProfile[] = [
  {
    id: -1,
    nickname: 'Marina',
    age: 29,
    city: 'São Paulo',
    photoUrl: null,
    matched: true,
    connectionPoint: 'Vocês dois valorizam conversas longas e um ritmo de vida parecido.',
    about:
      'Fotógrafa, apaixonada por feira de domingo e conversa que vai até tarde. Cozinho mais do que deveria e sempre chamo alguém pra comer junto.',
    basics: basicsFromPreferences({
      relationship_intention: 'serious_relationship',
      target_child_situation: 'wants_children',
      alcohol_frequency: 'social',
      smoking_frequency: 'never',
      religion_importance: 'low',
    }),
  },
];
