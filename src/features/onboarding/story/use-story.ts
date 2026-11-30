import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { completeStory, type OnboardingUser } from '@/features/onboarding/onboarding-service';
import {
  DEFAULT_ANSWER_MAX_LENGTH,
  fetchStory,
  saveStoryAnswer,
  type Story,
  type StoryAnswer,
} from '@/features/onboarding/story/story-service';
import { onboardingQueryKey } from '@/features/onboarding/use-onboarding';

export const storyQueryKey = ['me', 'onboarding', 'questions'] as const;

export function useStory(): UseQueryResult<Story> {
  return useQuery({
    queryKey: storyQueryKey,
    queryFn: ({ signal }) => fetchStory(signal),
    staleTime: Infinity,
  });
}

/** Salva em sequência e atualiza o cache após cada resposta confirmada pelo servidor. */
export function useSaveStoryAnswers(): UseMutationResult<void, Error, StoryAnswer[]> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (answers) => {
      const maxLength =
        queryClient.getQueryData<Story>(storyQueryKey)?.answer_max_length ??
        DEFAULT_ANSWER_MAX_LENGTH;

      for (const answer of answers) {
        const answerText = await saveStoryAnswer(answer, maxLength);
        queryClient.setQueryData<Story>(storyQueryKey, (previous) => {
          if (!previous) return previous;

          return {
            ...previous,
            chapters: previous.chapters.map((chapter) => ({
              ...chapter,
              questions: chapter.questions.map((question) =>
                question.id === answer.question_id
                  ? { ...question, answer_text: answerText }
                  : question,
              ),
            })),
          };
        });
      }
    },
  });
}

/** Conclui a narrativa e grava o usuário devolvido no cache do onboarding. */
export function useCompleteStory(): UseMutationResult<OnboardingUser, Error, void> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: completeStory,
    onSuccess: (user) => {
      queryClient.setQueryData<OnboardingUser>(onboardingQueryKey, user);
    },
  });
}

/** Mapa de todas as perguntas com resposta salva, sem as respostas nulas. */
export function answersByQuestion(story: Story | undefined): Record<number, string> {
  const answers: Record<number, string> = {};
  for (const chapter of story?.chapters ?? []) {
    for (const question of chapter.questions) {
      if (question.answer_text !== null) answers[question.id] = question.answer_text;
    }
  }
  return answers;
}
