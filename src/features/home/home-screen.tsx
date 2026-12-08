import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import {
  Button,
  colors,
  elevation,
  LocationLabel,
  motion,
  Notice,
  Photo,
  radii,
  Screen,
  showToast,
  sizes,
  spacing,
  Text,
  Wordmark,
} from '@/design-system';
import { SocialUnavailableError, useStartConversation } from '@/lib/social';

import { useSuggestions } from './use-suggestions';

const cardEntrance = FadeIn.duration(motion.fast).reduceMotion(ReduceMotion.System);

export function HomeScreen() {
  const suggestions = useSuggestions();
  const startConversation = useStartConversation();
  const [passedIds, setPassedIds] = useState(() => new Set<number>());
  const items = suggestions.data ?? [];
  const current = items.find((item) => !passedIds.has(item.profile_id));
  const passedCount = items.filter((item) => passedIds.has(item.profile_id)).length;

  function handlePass() {
    if (!current || startConversation.isPending) return;
    // PROPOSTA: sem rota no back-end; os IDs passados ficam só nesta tela em memória.
    setPassedIds((ids) => new Set(ids).add(current.profile_id));
  }

  async function handleStartConversation() {
    if (!current || startConversation.isPending) return;

    try {
      const conversationId = await startConversation.mutateAsync({
        personId: current.profile_id,
        nickname: current.nickname,
        age: current.age,
        city: current.city,
      });
      router.push(`/chat/${conversationId}`);
    } catch (error) {
      if (error instanceof SocialUnavailableError) {
        showToast({ tone: 'info', title: error.message });
        return;
      }
      showToast({
        tone: 'error',
        title: 'Não foi possível abrir a conversa',
        message: 'Tente conversar de novo em instantes.',
      });
    }
  }

  return (
    <Screen bottomInset={false}>
      <View style={styles.layout}>
        <View style={styles.header}>
          <Wordmark />
          {current ? (
            <Text variant="bodySmall" color="textSecondary" accessibilityLiveRegion="polite">
              {passedCount + 1} de {items.length} hoje
            </Text>
          ) : null}
        </View>

        {suggestions.isPending ? (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.primary} accessibilityLabel="Buscando sugestões" />
          </View>
        ) : suggestions.isError && !suggestions.data ? (
          <View style={styles.centered}>
            <Notice message="Não foi possível buscar suas sugestões. Tente de novo em instantes." />
            <View style={styles.stateAction}>
              <Button
                label="Tentar de novo"
                loading={suggestions.isFetching}
                onPress={() => void suggestions.refetch()}
              />
            </View>
          </View>
        ) : items.length === 0 ? (
          <View style={styles.centered}>
            <Text variant="heading" align="center" accessibilityRole="header">
              Sua próxima prosa vem aí
            </Text>
            <Text color="textSecondary" align="center">
              Ainda não há sugestões para você. Isso pode acontecer se seu e-mail ainda não foi
              verificado ou sua localização não está disponível. Se já estiver tudo certo, novas
              pessoas podem aparecer com o tempo.
            </Text>
            <View style={styles.stateAction}>
              <Button
                label="Atualizar"
                loading={suggestions.isFetching}
                onPress={() => void suggestions.refetch()}
              />
            </View>
          </View>
        ) : !current ? (
          <View style={styles.centered}>
            <Text variant="title" align="center" accessibilityRole="header">
              Por hoje é isso
            </Text>
            <Text color="textSecondary" align="center">
              Você viu todas as sugestões de hoje. Que tal continuar uma boa prosa nas suas
              conversas?
            </Text>
            <View style={styles.stateAction}>
              <Button
                label="Atualizar"
                variant="secondary"
                loading={suggestions.isFetching}
                onPress={() => void suggestions.refetch()}
              />
              <Button label="Ver Conversas" onPress={() => router.push('/conversations')} />
            </View>
          </View>
        ) : (
          <>
            <View style={styles.cardArea}>
              <Animated.View
                key={current.profile_id}
                entering={Platform.OS === 'web' ? undefined : cardEntrance}
                style={styles.cardWrap}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Ver perfil de ${current.nickname}, ${current.age} anos`}
                  accessibilityHint="Abre as informações dessa pessoa"
                  disabled={startConversation.isPending}
                  onPress={() =>
                    router.push({
                      pathname: '/person/[id]',
                      params: {
                        id: current.profile_id,
                        nickname: current.nickname,
                        age: current.age,
                        city: current.city ?? '',
                      },
                    })
                  }
                  style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
                >
                  <Photo
                    name={current.nickname}
                    blurred
                    aspectRatio={sizes.cardPhotoRatio}
                    style={styles.photo}
                  />
                  <View style={styles.cardDetails}>
                    <Text variant="title">
                      {current.nickname}, {current.age}
                    </Text>
                    <View style={styles.location}>
                      <LocationLabel
                        city={
                          current.city?.trim() ||
                          `a ${current.distance_km.toLocaleString('pt-BR')} km`
                        }
                      />
                    </View>
                  </View>
                </Pressable>
              </Animated.View>
            </View>
            <View style={styles.actions}>
              <View style={styles.passAction}>
                <Button
                  label="Passar"
                  variant="secondary"
                  disabled={startConversation.isPending}
                  onPress={handlePass}
                />
              </View>
              <View style={styles.conversationAction}>
                <Button
                  label="Conversar"
                  loading={startConversation.isPending}
                  onPress={handleStartConversation}
                />
              </View>
            </View>
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1 },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  stateAction: { width: '100%', paddingTop: spacing.sm, gap: spacing.sm },
  cardArea: {
    flex: 1,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  cardWrap: { flexShrink: 1 },
  card: {
    flexShrink: 1,
    minHeight: sizes.touchTarget,
    backgroundColor: colors.background,
    borderRadius: radii.card,
    padding: spacing.sm,
    ...elevation.card,
  },
  cardPressed: { backgroundColor: colors.backgroundPressed },
  photo: { flexShrink: 1, minHeight: sizes.touchTarget },
  cardDetails: {
    padding: spacing.sm,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  location: { alignItems: 'flex-start' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  passAction: { flex: 2 },
  conversationAction: { flex: 3 },
});
