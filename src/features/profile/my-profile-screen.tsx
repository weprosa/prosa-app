import { router, usePathname } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button, IconButton, Screen, showToast, spacing } from '@/design-system';
import type { MyPhoto } from '@/lib/social';

import { ProfileContent, type ProfileTab } from './components/profile-content';
import { ProfileHeader } from './components/profile-header';
import { ProfileInformation } from './components/profile-information';
import { ProfileStatus } from './components/profile-status';
import { logout, useMyProfile } from './my-profile-service';

const PHOTOS: readonly MyPhoto[] = [];

export function MyProfileScreen() {
  const pathname = usePathname();
  const profile = useMyProfile(pathname === '/profile');
  const [tab, setTab] = useState<ProfileTab>('photos');
  const [loggingOut, setLoggingOut] = useState(false);
  const leaving = useRef(false);

  async function leave() {
    if (leaving.current) return;
    leaving.current = true;
    setLoggingOut(true);
    try {
      await logout();
    } catch {
      showToast({
        tone: 'error',
        title: 'Não deu para sair',
        message: 'Tente sair da conta de novo.',
      });
    } finally {
      leaving.current = false;
      setLoggingOut(false);
    }
  }

  function openSettings() {
    Alert.alert('Sua conta', undefined, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair da conta',
        style: 'destructive',
        onPress: () => {
          Alert.alert('Sair da conta?', 'Você pode entrar de novo quando quiser.', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Sair da conta', style: 'destructive', onPress: () => void leave() },
          ]);
        },
      },
    ]);
  }

  const settings = (
    <View style={styles.topBar}>
      <IconButton
        icon="settings-outline"
        accessibilityLabel="Configurações da conta"
        onPress={openSettings}
        disabled={loggingOut}
        accessibilityState={{ busy: loggingOut, disabled: loggingOut }}
      />
    </View>
  );
  if (!profile.data)
    return (
      <Screen bottomInset={false}>
        {settings}
        <ProfileStatus
          error={profile.isError}
          retrying={profile.isFetching}
          onRetry={() => void profile.refetch()}
        />
      </Screen>
    );

  return (
    <ProfileContent
      bottomInset={false}
      header={
        <>
          {settings}
          <View style={styles.header}>
            <ProfileHeader {...profile.data} />
            <View style={styles.edit}>
              <Button
                label="Editar perfil"
                variant="secondary"
                size="sm"
                icon="pencil-outline"
                onPress={() =>
                  router.push({ pathname: '/onboarding/profile', params: { edit: '1' } })
                }
              />
            </View>
          </View>
        </>
      }
      information={
        <ProfileInformation
          basics={profile.data.basics}
          ownProfile
          onEditBasics={() =>
            router.push({ pathname: '/onboarding/preferences', params: { edit: '1' } })
          }
        />
      }
      tab={tab}
      onChangeTab={setTab}
      nickname={profile.data.nickname}
      photos={PHOTOS}
      photosMessage="Suas fotos vão aparecer aqui. Toque em + para saber mais."
      onAddPhoto={() =>
        showToast({
          tone: 'info',
          title: 'Fotos em breve',
          message: 'O envio de fotos chega em breve.',
        })
      }
    />
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'flex-end' },
  header: { gap: spacing.md, paddingBottom: spacing.lg },
  edit: { alignSelf: 'center' },
});
