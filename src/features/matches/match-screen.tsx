import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActionButton, ConnectionPortraits, Notice, Screen, spacing, Text } from '@/design-system';
import { useMyProfile } from '@/features/profile/my-profile-service';
import { matchQueryKeys } from '@/lib/matches';
import { paramNumber, paramString } from '@/lib/route-params';
import { socialQueryKeys } from '@/lib/social';

function continueDiscovering() {
  router.dismissTo('/home');
}

export function MatchScreen() {
  const params = useLocalSearchParams<{
    personId?: string | string[];
    nickname?: string | string[];
  }>();
  const parsedId = paramNumber(params.personId);
  const personId =
    parsedId && Number.isSafeInteger(parsedId) && parsedId > 0 ? parsedId : undefined;
  const rawNickname = paramString(params.nickname)?.trim();
  const nickname =
    rawNickname && !/[\u0000-\u001f\u007f]/.test(rawNickname) ? rawNickname : 'essa pessoa';
  const client = useQueryClient();
  const profile = useMyProfile(!!personId);
  const openingChat = useRef(false);

  useEffect(() => {
    if (!personId) return;
    void client.invalidateQueries({ queryKey: matchQueryKeys.all });
    void client.invalidateQueries({ queryKey: socialQueryKeys.conversations });
  }, [client, personId]);

  function startChat() {
    if (!personId || openingChat.current) return;
    openingChat.current = true;
    router.replace({ pathname: '/chat/[personId]', params: { personId, nickname } });
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false, title: 'Deu prosa!' }} />
      <Screen scroll>
        {personId ? (
          <>
            <View style={styles.celebration}>
              <ConnectionPortraits nickname={nickname} ownNickname={profile.data?.nickname} />
              <View style={styles.text}>
                <Text variant="display" align="center" accessibilityRole="header">
                  Deu prosa!
                </Text>
                <Text align="center" color="textSecondary">
                  Vocês dois querem se conhecer.
                </Text>
              </View>
            </View>
            <View style={styles.actions}>
              <ActionButton label="Começar uma prosa" onPress={startChat} />
              <ActionButton
                label="Continuar conhecendo pessoas"
                variant="secondary"
                onPress={continueDiscovering}
              />
            </View>
          </>
        ) : (
          <View style={styles.invalid}>
            <Notice message="Não deu para encontrar essa conexão. Volte ao Início para continuar." />
            <ActionButton label="Voltar ao Início" onPress={continueDiscovering} />
          </View>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  celebration: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xxl,
    paddingVertical: spacing.xxl,
  },
  text: { gap: spacing.sm },
  actions: { gap: spacing.sm },
  invalid: { flex: 1, justifyContent: 'center', gap: spacing.lg },
});
