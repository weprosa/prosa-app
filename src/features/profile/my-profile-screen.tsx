import { router, usePathname } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, IconButton, Screen, spacing } from '@/design-system';
import { useMyPhotos, useReloadExpiredPhotos } from '@/lib/photos';

import { ProfileContent, type ProfileTab } from './components/profile-content';
import { ProfileHeader } from './components/profile-header';
import { ProfileInformation } from './components/profile-information';
import { ProfileStatus } from './components/profile-status';
import { useMyProfile } from './my-profile-service';

export function MyProfileScreen() {
  const pathname = usePathname();
  const profile = useMyProfile(pathname === '/profile');
  const photos = useMyPhotos();
  const reloadPhotos = useReloadExpiredPhotos();
  const [tab, setTab] = useState<ProfileTab>('photos');
  // A principal é a de menor posição, mesmo que a numeração do servidor não comece em 0.
  const orderedPhotos = photos.data && [...photos.data].sort((a, b) => a.position - b.position);

  const settings = (
    <View style={styles.topBar}>
      <IconButton
        icon="settings-outline"
        accessibilityLabel="Configurações"
        onPress={() => router.navigate('/settings')}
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
            <ProfileHeader
              {...profile.data}
              photo={orderedPhotos?.[0]}
              onPhotoError={reloadPhotos}
            />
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
      photos={orderedPhotos}
      photosError={photos.isError}
      retryingPhotos={photos.isFetching}
      onRetryPhotos={() => void photos.refetch()}
      onPhotoError={reloadPhotos}
      onEditPhotos={() =>
        router.navigate({ pathname: '/onboarding/photos', params: { edit: '1' } })
      }
    />
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'flex-end' },
  header: { gap: spacing.md, paddingBottom: spacing.lg },
  edit: { alignSelf: 'center' },
});
