import { api } from '@/lib/api/client';

// Contrato do prosa-api em main, commit 0b12520 (2026-11-28). Capítulos e perguntas vêm do
// back-end: incluir, trocar ou reordenar perguntas não exige nova versão do app. Ver docs/adr/0011.

export type StoryQuestion = {
  id: number;
  key: string;
  question: string;
  sort_order: number;
  answer_text: string | null;
};

export type StoryChapter = {
  id: number;
  key: string;
  title: string;
  sort_order: number;
  questions: StoryQuestion[];
};

export type Story = { answer_max_length: number; chapters: StoryChapter[] };

/** Texto vazio depois de `trim()` apaga a resposta daquela pergunta. */
export type StoryAnswer = { question_id: number; text: string };

/** Limite usado se a API não informar `answer_max_length`. */
export const DEFAULT_ANSWER_MAX_LENGTH = 2000;

type QuestionsResponse = {
  answer_max_length?: number;
  chapters: (Omit<StoryChapter, 'questions'> & {
    questions?: (Omit<StoryQuestion, 'answer_text'> & { answer_text?: string | null })[];
  })[];
};

type AnswerResponse = { answer: { question_id: number; answer_text: string } };

const bySortOrder = (a: { sort_order: number }, b: { sort_order: number }) =>
  a.sort_order - b.sort_order;

/** Capítulos e perguntas ativos, em ordem, com a resposta da pessoa logada. */
export async function fetchStory(signal?: AbortSignal): Promise<Story> {
  const response = await api<QuestionsResponse>('/v1/me/onboarding/questions', { signal });

  const chapters = response.chapters
    .map((chapter) => ({
      ...chapter,
      questions: (chapter.questions ?? [])
        .map((question) => ({ ...question, answer_text: question.answer_text?.trim() || null }))
        .sort(bySortOrder),
    }))
    .filter((chapter) => chapter.questions.length > 0)
    .sort(bySortOrder);

  return {
    answer_max_length: response.answer_max_length ?? DEFAULT_ANSWER_MAX_LENGTH,
    chapters,
  };
}

/**
 * Salva ou apaga uma resposta. Devolve o texto gravado, ou `null` quando a resposta foi apagada.
 * `DELETE` responde 204; apagar uma resposta que não existe também é aceito.
 */
export async function saveStoryAnswer(
  { question_id, text }: StoryAnswer,
  maxLength: number,
): Promise<string | null> {
  const path = `/v1/me/onboarding/questions/${question_id}/answer`;
  const answer = text.trim().slice(0, maxLength);

  if (!answer) {
    await api<null>(path, { method: 'DELETE' });
    return null;
  }

  const response = await api<AnswerResponse>(path, {
    method: 'PUT',
    body: { answer_text: answer },
  });
  return response.answer.answer_text;
}
