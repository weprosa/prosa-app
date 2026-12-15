import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  borderWidths,
  Button,
  colors,
  ConnectionPoint,
  elevation,
  IconButton,
  Notice,
  radii,
  Screen,
  showToast,
  spacing,
} from '@/design-system';
import {
  isUnavailableForInterest,
  sentInterestIds,
  usePendingMatchRequests,
  useSendInterest,
} from '@/lib/matches';
import { paramNumber, paramString } from '@/lib/route-params';
import {
  SocialUnavailableError,
  usePersonProfile,
  useStartConversation,
  type MyPhoto,
} from '@/lib/social';

import { ProfileContent, type ProfileTab } from './components/profile-content';
import { ProfileHeader } from './components/profile-header';
import { ProfileInformation } from './components/profile-information';
import { ProfileStatus } from './components/profile-status';

const PHOTOS: readonly MyPhoto[] = [];

export function PersonProfileScreen() {
  const params = useLocalSearchParams<{
    id?: string | string[];
    nickname?: string | string[];
    age?: string | string[];
    city?: string | string[];
    from?: string | string[];
  }>();
  const personId = paramNumber(params.id) ?? NaN;
  const validId = Number.isInteger(personId) && personId !== 0;
  const profile = usePersonProfile(validId ? personId : NaN);
  const conversation = useStartConversation();
  const pendingRequests = usePendingMatchRequests();
  const sendInterest = useSendInterest();
  const [matchedNow, setMatchedNow] = useState(false);
  const starting = useRef(false);
  const [tab, setTab] = useState<ProfileTab>('information');
  const fallbackAge = paramNumber(params.age) ?? NaN;
  const person = profile.data;
  const nickname = person?.nickname ?? (paramString(params.nickname)?.trim() || 'Perfil');
  const age =
    person?.age ?? (Number.isInteger(fallbackAge) && fallbackAge >= 18 ? fallbackAge : null);
  const matched = matchedNow || (person?.matched ?? false);
  const interestSent = validId && sentInterestIds(pendingRequests.data).has(personId);
  const city = person ? person.city : paramString(params.city)?.trim() || null;

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  }

  function startConversation() {
    if (starting.current || !validId) return;
    if (paramString(params.from) === 'chat' && router.canGoBack()) {
      router.back();
      return;
    }
    starting.current = true;
    conversation.mutate(
      { personId, nickname, age, city },
      {
        onSuccess: (conversationId) =>
          router.navigate({ pathname: '/chat/[id]', params: { id: conversationId } }),
        onError: (error) => {
          if (error instanceof SocialUnavailableError) {
            showToast({ tone: 'info', title: error.message });
            return;
          }
          showToast({
            tone: 'error',
            title: 'Não deu para abrir a conversa',
            message: 'Confira sua conexão e toque em Conversar para tentar de novo.',
          });
        },
        onSettled: () => {
          starting.current = false;
        },
      },
    );
  }

  function handleInterest() {
    if (!validId || sendInterest.isPending || interestSent) return;
    sendInterest.mutate(personId, {
      onSuccess: (request) => {
        if (request.status === 'accepted') {
          setMatchedNow(true);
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
          showToast({
            tone: 'info',
            title: `${nickname} não está mais disponível`,
            message: 'Volte ao Início para ver outras sugestões.',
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

  const topBar = (
    <View style={styles.topBar}>
      <IconButton icon="chevron-back" accessibilityLabel="Voltar" onPress={goBack} />
      <IconButton
        icon="ellipsis-horizontal"
        accessibilityLabel="Mais opções do perfil"
        onPress={() =>
          showToast({
            tone: 'info',
            title: 'Mais opções em breve',
            message: 'Denunciar e bloquear chegam em breve.',
          })
        }
      />
    </View>
  );

  if (!validId)
    return (
      <Screen>
        {topBar}
        <Notice message="Não encontramos esse perfil. Volte e escolha uma pessoa de novo." />
      </Screen>
    );
  if (profile.data === undefined)
    return (
      <Screen>
        {topBar}
        <ProfileStatus
          error={profile.isError}
          retrying={profile.isFetching}
          onRetry={() => void profile.refetch()}
        />
      </Screen>
    );

  return (
    <ProfileContent
      header={
        <>
          {topBar}
          <View style={styles.header}>
            <ProfileHeader
              nickname={nickname}
              age={age}
              city={city}
              photoUrl={person?.photoUrl}
              blurred={!matched}
            />
            {person?.connectionPoint ? (
              <View style={styles.connection}>
                <ConnectionPoint text={person.connectionPoint} />
              </View>
            ) : null}
            {matched ? (
              <Button
                label="Conversar"
                icon="chatbubble-outline"
                loading={conversation.isPending}
                onPress={startConversation}
              />
            ) : interestSent ? (
              <Button
                label="Interesse enviado"
                icon="checkmark"
                variant="secondary"
                disabled
                accessibilityHint={`Vocês dão match se ${nickname} também quiser te conhecer`}
              />
            ) : (
              <Button
                label="Quero conhecer"
                icon="heart-outline"
                loading={sendInterest.isPending}
                onPress={handleInterest}
              />
            )}
          </View>
        </>
      }
      information={
        <ProfileInformation
          about={person?.about}
          basics={person?.basics ?? []}
          emptyMessage={`Em breve você vai ver mais sobre ${nickname} aqui.`}
        />
      }
      tab={tab}
      onChangeTab={setTab}
      nickname={nickname}
      photos={PHOTOS}
      photosLocked={!matched}
      photosMessage={
        matched
          ? 'Ainda não há fotos neste perfil.'
          : 'As fotos aparecem depois que vocês derem match.'
      }
    />
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between' },
  header: { gap: spacing.lg, paddingBottom: spacing.lg },
  connection: {
    backgroundColor: colors.background,
    borderWidth: borderWidths.default,
    borderColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing.md,
    ...elevation.card,
  },
});
