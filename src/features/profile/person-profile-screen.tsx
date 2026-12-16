import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, IconButton, Notice, Screen, showToast, spacing } from '@/design-system';
import { ApiError } from '@/lib/api/client';
import {
  findRequestFor,
  hasSentInterest,
  useMatches,
  usePendingRequests,
  useSendInterest,
} from '@/lib/matches';
import { paramNumber, paramString } from '@/lib/route-params';
import { getActiveSessionId } from '@/lib/session-reset';

import { ProfileHeader } from './components/profile-header';

export function PersonProfileScreen() {
  const params = useLocalSearchParams<{
    id?: string | string[];
    nickname?: string | string[];
    age?: string | string[];
    city?: string | string[];
    from?: string | string[];
  }>();
  const personId = paramNumber(params.id) ?? NaN;
  const validId = Number.isSafeInteger(personId) && personId > 0;
  const matches = useMatches();
  const pending = usePendingRequests();
  const interest = useSendInterest();
  const sending = useRef(false);
  const [unavailablePersonId, setUnavailablePersonId] = useState<number | null>(null);
  const unavailable = unavailablePersonId === personId;
  const routeAge = paramNumber(params.age) ?? NaN;
  const nickname = paramString(params.nickname)?.trim() || 'Perfil';
  const age = Number.isInteger(routeAge) && routeAge >= 18 ? routeAge : null;
  const city = paramString(params.city)?.trim() || null;
  const matched = findRequestFor(matches.data, personId)?.status === 'accepted';
  const sent =
    hasSentInterest(pending.data, personId) ||
    (interest.data?.person.id === personId && interest.data.status === 'pending');
  const stateUnavailable =
    !matched && (!matches.data || !pending.data || matches.isError || pending.isError);
  const checking = !matched && (matches.isPending || pending.isPending);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  }

  function openChat() {
    if (paramString(params.from) === 'chat' && router.canGoBack()) router.back();
    else router.navigate({ pathname: '/chat/[personId]', params: { personId, nickname } });
  }

  async function handlePrimaryAction() {
    if (!validId || sending.current) return;
    if (matched) {
      openChat();
      return;
    }
    if (sent || stateUnavailable || unavailable) return;
    sending.current = true;
    const sessionId = getActiveSessionId();
    try {
      const request = await interest.mutateAsync(personId);
      if (getActiveSessionId() !== sessionId) return;
      if (request.status === 'accepted') {
        router.push({
          pathname: '/match/[personId]',
          params: { personId, nickname: request.person.nickname },
        });
      } else if (request.status === 'pending') {
        showToast({
          tone: 'info',
          title: 'Interesse enviado',
          message: `Se ${nickname} também quiser conhecer você, a conversa abre.`,
        });
      }
    } catch (error) {
      if (getActiveSessionId() !== sessionId) return;
      if (error instanceof ApiError) {
        if (error.status === 401) return;
        if (error.status === 409 || error.status === 404) {
          setUnavailablePersonId(personId);
          showToast({
            tone: 'info',
            title: 'Essa pessoa não está mais disponível.',
            message: 'Continue conhecendo pessoas.',
          });
          return;
        }
      }
      showToast({
        tone: 'error',
        title: 'Não deu para enviar o interesse',
        message: 'Espere um pouco antes de tentar de novo.',
      });
    } finally {
      sending.current = false;
    }
  }

  const topBar = (
    <View style={styles.topBar}>
      <IconButton icon="chevron-back" accessibilityLabel="Voltar" onPress={goBack} />
    </View>
  );

  if (!validId)
    return (
      <Screen>
        {topBar}
        <Notice message="Não encontramos esse perfil. Volte e escolha uma pessoa de novo." />
      </Screen>
    );

  return (
    <Screen scroll>
      {topBar}
      <View style={styles.header}>
        <ProfileHeader nickname={nickname} age={age} city={city} />
        <Button
          label={matched ? 'Conversar' : sent ? 'Interesse enviado' : 'Quero conhecer'}
          icon={matched ? 'chatbubble-outline' : undefined}
          loading={interest.isPending || checking}
          disabled={!matched && (sent || stateUnavailable || unavailable)}
          onPress={() => void handlePrimaryAction()}
        />
        {stateUnavailable && !checking ? (
          <>
            <Notice message="Não deu para conferir seu interesse. Confira sua conexão e tente de novo." />
            <Button
              label="Tentar de novo"
              variant="secondary"
              loading={matches.isFetching || pending.isFetching}
              onPress={() => {
                void matches.refetch();
                void pending.refetch();
              }}
            />
          </>
        ) : null}
      </View>
      <Notice message={`Em breve, você vai poder ler aqui o que ${nickname} contou sobre si.`} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row' },
  header: { gap: spacing.lg, paddingBottom: spacing.lg },
});
