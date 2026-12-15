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
import {
  isUnavailableForInterest,
  sentInterestIds,
  usePendingMatchRequests,
  useSendInterest,
} from '@/lib/matches';

import { useSuggestions } from './use-suggestions';

const cardEntrance = FadeIn.duration(motion.fast).reduceMotion(ReduceMotion.System);

export function HomeScreen() {
  const suggestions = useSuggestions();
  const pendingRequests = usePendingMatchRequests();
  const sendInterest = useSendInterest();
  const [skippedIds, setSkippedIds] = useState(() => new Set<number>());
  const items = suggestions.data ?? [];
  // A API só tira a pessoa das sugestões depois do match ou da recusa: quem já recebeu
  // seu interesse e ainda não respondeu é pulado aqui.
  const sentIds = sentInterestIds(pendingRequests.data);
  const current = items.find(
    (item) => !skippedIds.has(item.profile_id) && !sentIds.has(item.profile_id),
  );
  const position = current ? items.indexOf(current) + 1 : items.length;
  const loading = suggestions.isPending || (pendingRequests.isPending && !pendingRequests.isError);

  function skip(profileId: number) {
    setSkippedIds((ids) => new Set(ids).add(profileId));
  }

  function handlePass() {
    if (!current || sendInterest.isPending) return;
    // PROPOSTA: sem rota no back-end; quem você passou fica só nesta tela, em memória.
    skip(current.profile_id);
  }

  function handleInterest() {
    if (!current || sendInterest.isPending) return;
    const { profile_id: profileId, nickname } = current;

    sendInterest.mutate(profileId, {
      onSuccess: (request) => {
        skip(profileId);
        if (request.status === 'accepted') {
          showToast({
            title: `Você e ${nickname} deram match!`,
            message: 'Vocês dois querem se conhecer.',
          });
          return;
        }
        showToast({
          title: 'Interesse enviado',
          message: `Se ${nickname} também quiser te conhecer, vocês dão match.`,
        });
      },
      onError: (error) => {
        if (isUnavailableForInterest(error)) {
          skip(profileId);
          showToast({
            tone: 'info',
            title: `${nickname} não está mais disponível`,
            message: 'Seguimos para a próxima sugestão.',
          });
          return;
        }
        showToast({
          tone: 'error',
          title: 'Não deu para enviar seu interesse',
          message: 'Confira sua conexão e toque em Quero conhecer de novo.',
        });
      },
    });
  }

  return (
    <Screen bottomInset={false}>
      <View style={styles.layout}>
        <View style={styles.header}>
          <Wordmark />
          {current ? (
            <Text variant="bodySmall" color="textSecondary" accessibilityLiveRegion="polite">
              {position} de {items.length} hoje
            </Text>
          ) : null}
        </View>

        {loading ? (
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
                  disabled={sendInterest.isPending}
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
                  disabled={sendInterest.isPending}
                  onPress={handlePass}
                />
              </View>
              <View style={styles.interestAction}>
                <Button
                  label="Quero conhecer"
                  icon="heart-outline"
                  loading={sendInterest.isPending}
                  onPress={handleInterest}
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
  interestAction: { flex: 3 },
});
