import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import {
  ActionButton,
  Button,
  colors,
  Notice,
  Screen,
  spacing,
  Text,
  Wordmark,
} from '@/design-system';

import { SuggestionCard } from './suggestion-card';
import { useHomeDeck } from './use-home-deck';

export function HomeScreen() {
  const deck = useHomeDeck();
  const { current } = deck;
  const previousId = useRef(current?.profile_id);
  const currentId = current?.profile_id;
  const nickname = current?.nickname;
  const age = current?.age;

  useEffect(() => {
    if (!currentId) return;
    const previous = previousId.current;
    previousId.current = currentId;
    if (!previous || previous === currentId) return;
    const announcement = `Próxima sugestão: ${nickname}${age == null ? '' : `, ${age} anos`}.`;
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(announcement, { queue: true });
    } else {
      AccessibilityInfo.announceForAccessibility(announcement);
    }
  }, [currentId, nickname, age]);

  return (
    <Screen bottomInset={false}>
      <View style={styles.layout}>
        <View style={styles.header}>
          <Wordmark />
          {current ? (
            <Text variant="bodySmall" color="textSecondary" accessibilityLiveRegion="polite">
              {deck.position} de {deck.total} hoje
            </Text>
          ) : null}
        </View>

        {deck.loading ? (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.primary} accessibilityLabel="Buscando sugestões" />
          </View>
        ) : deck.failed ? (
          <View style={styles.centered}>
            <Notice message="Não foi possível buscar suas sugestões. Tente de novo em instantes." />
            <View style={styles.stateAction}>
              <Button
                label="Tentar de novo"
                loading={deck.refreshing}
                onPress={() => void deck.refresh()}
              />
            </View>
          </View>
        ) : !deck.exhausted && !current ? (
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
                loading={deck.refreshing}
                onPress={() => void deck.refresh()}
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
                loading={deck.refreshing}
                onPress={() => void deck.refresh()}
              />
              <Button label="Ver Conversas" onPress={() => router.push('/conversations')} />
            </View>
          </View>
        ) : (
          <>
            <View style={styles.cardArea}>
              <View style={styles.cardStack}>
                {deck.upcoming ? (
                  <View
                    pointerEvents="none"
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={StyleSheet.absoluteFill}
                  >
                    <SuggestionCard person={deck.upcoming} busy preview onAction={deck.act} />
                  </View>
                ) : null}
                <SuggestionCard
                  key={current.profile_id}
                  person={current}
                  busy={deck.busy}
                  onAction={deck.act}
                />
              </View>
            </View>
            <View style={styles.actions}>
              <View style={styles.passAction}>
                <ActionButton
                  label="Passar"
                  icon="close"
                  variant="secondary"
                  disabled={deck.busy}
                  loading={deck.activeAction === 'pass'}
                  onPress={() => void deck.act('pass')}
                />
              </View>
              <View style={styles.interestAction}>
                <ActionButton
                  label="Quero conhecer"
                  icon="heart"
                  disabled={deck.busy}
                  loading={deck.activeAction === 'interest'}
                  onPress={() => void deck.act('interest')}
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
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.md },
  stateAction: { width: '100%', paddingTop: spacing.sm, gap: spacing.sm },
  cardArea: { flex: 1, paddingTop: spacing.lg, paddingBottom: spacing.lg },
  cardStack: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  passAction: { flex: 1 },
  interestAction: { flex: 2 },
});
