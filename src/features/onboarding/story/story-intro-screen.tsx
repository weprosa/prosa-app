import { router } from 'expo-router';
import { useRef } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import {
  Button,
  colors,
  Divider,
  IconButton,
  Notice,
  Screen,
  showToast,
  sizes,
  spacing,
  Text,
  TextButton,
} from '@/design-system';

import { LIFESTYLE_HREF, STORY_DONE_HREF } from '@/features/onboarding/steps';
import { useCompleteStory, useStory } from '@/features/onboarding/story/use-story';

/** Sem capítulos carregados, a contagem fica de fora em vez de mostrar "São 0 capítulos". */
function chaptersSummary(count: number) {
  if (count === 0) return '';
  return count === 1
    ? 'É 1 capítulo com perguntas abertas. '
    : `São ${count} capítulos com perguntas abertas. `;
}

export function StoryIntroScreen() {
  const story = useStory();
  const chapters = story.data?.chapters ?? [];
  const loading = !story.data && (!story.isError || story.isFetching);
  const unavailable = story.isError || (!loading && chapters.length === 0);
  const completeStory = useCompleteStory();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(LIFESTYLE_HREF));

  // Trava síncrona contra toque duplo antes do próximo render.
  const skipping = useRef(false);

  const skipStory = () => {
    if (skipping.current) return;
    skipping.current = true;

    completeStory.mutate(undefined, {
      onSettled: () => {
        skipping.current = false;
      },
      onSuccess: () => router.replace(STORY_DONE_HREF),
      onError: () => {
        showToast({
          tone: 'error',
          title: 'Não deu para continuar',
          message: 'Confira sua conexão e tente de novo.',
        });
      },
    });
  };

  return (
    <Screen>
      <FlatList
        data={unavailable ? [] : chapters}
        keyExtractor={(chapter) => chapter.key}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <View style={styles.topBar}>
              <IconButton
                icon="chevron-back"
                accessibilityLabel="Voltar"
                onPress={goBack}
                disabled={completeStory.isPending}
              />
            </View>

            <View style={styles.header}>
              <Text variant="title" accessibilityRole="header">
                Agora é a sua vez de contar
              </Text>
              <Text color="textSecondary">
                {chaptersSummary(chapters.length)}Você pode escrever ou falar. Pode pular qualquer
                pergunta ou o capítulo inteiro se quiser.
              </Text>
            </View>

            <Divider />
          </>
        }
        renderItem={({ item: chapter, index }) => (
          <>
            <View style={styles.chapter}>
              <Text variant="heading" color="link" style={styles.number}>
                {index + 1}
              </Text>
              <Text variant="heading">{chapter.title}</Text>
            </View>
            <Divider />
          </>
        )}
        ListEmptyComponent={
          <View style={styles.status}>
            {loading ? (
              <ActivityIndicator
                color={colors.primary}
                accessibilityLabel="Carregando as perguntas"
              />
            ) : (
              <>
                <Notice message="Não foi possível carregar as perguntas. Confira sua internet e tente de novo." />
                <Button
                  label="Tentar de novo"
                  variant="secondary"
                  onPress={() => void story.refetch()}
                  loading={story.isFetching}
                  disabled={completeStory.isPending}
                />
              </>
            )}
          </View>
        }
        ListFooterComponentStyle={styles.listFooter}
        ListFooterComponent={
          <View style={styles.footer}>
            <Notice
              icon="lock-closed-outline"
              message="Suas respostas ficam privadas. Você pode voltar e editar depois."
            />
            <Button
              label="Começar"
              onPress={() => router.push('/onboarding/story/questions')}
              disabled={loading || unavailable || completeStory.isPending}
            />
            <TextButton
              label="Pular essa etapa"
              onPress={skipStory}
              disabled={completeStory.isPending}
              accessibilityState={{ disabled: completeStory.isPending }}
            />
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1 },
  listFooter: { flex: 1 },
  status: { gap: spacing.md, paddingTop: spacing.lg },
  topBar: { width: sizes.touchTarget, marginLeft: -spacing.sm, marginBottom: spacing.xs },
  header: { gap: spacing.xxs, marginTop: spacing.lg, marginBottom: spacing.lg },
  chapter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  // Coluna fixa: os numerais têm larguras diferentes e os títulos precisam alinhar.
  number: { width: spacing.xl },
  footer: { flex: 1, justifyContent: 'flex-end', paddingTop: spacing.xl, gap: spacing.md },
});
