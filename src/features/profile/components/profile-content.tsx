import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';

import {
  Button,
  colors,
  motion,
  Notice,
  Photo,
  Screen,
  sizes,
  spacing,
  Text,
  UnderlineTabs,
  type UnderlineTabOption,
} from '@/design-system';
import { MAX_PROFILE_PHOTOS, type ProfilePhoto } from '@/lib/photos';

export type ProfileTab = 'photos' | 'information';
const TABS: readonly UnderlineTabOption<ProfileTab>[] = [
  { value: 'photos', label: 'Fotos', icon: 'grid-outline' },
  { value: 'information', label: 'Informações', icon: 'reorder-three-outline' },
];
type PhotoItem = { type: 'photo'; photo: ProfilePhoto } | { type: 'add' };
type PhotosStatusProps = {
  /** Em ordem de posição. `undefined` enquanto a lista não chegou. */
  photos: readonly ProfilePhoto[] | undefined;
  photosError: boolean;
  retryingPhotos: boolean;
  onRetryPhotos: () => void;
};
type ProfileContentProps = PhotosStatusProps & {
  header: ReactNode;
  information: ReactNode;
  tab: ProfileTab;
  onChangeTab: (tab: ProfileTab) => void;
  nickname: string;
  /** Uma foto não abriu (ex.: URL vencida). */
  onPhotoError: () => void;
  /** Abre a tela que adiciona e remove fotos. */
  onEditPhotos: () => void;
  bottomInset?: boolean;
};

function photoLabel(index: number, total: number) {
  return `${index === 0 ? 'Foto principal' : `Foto ${index + 1} de ${total}`}. Editar fotos`;
}

/** Abaixo da grade: carregando, falha ou convite. Uma falha não esconde as fotos já carregadas. */
function PhotosStatus({ photos, photosError, retryingPhotos, onRetryPhotos }: PhotosStatusProps) {
  if (photosError)
    return (
      <View style={styles.status} accessibilityLiveRegion="polite">
        <Notice
          message={`Não deu para ${photos ? 'atualizar' : 'carregar'} suas fotos. Confira sua conexão e tente de novo.`}
        />
        <Button
          label="Tentar de novo"
          variant="secondary"
          loading={retryingPhotos}
          onPress={onRetryPhotos}
        />
      </View>
    );
  if (!photos)
    return (
      <View style={styles.status} accessibilityLiveRegion="polite">
        <ActivityIndicator color={colors.primary} />
        <Text variant="bodySmall" color="textSecondary" align="center">
          Carregando suas fotos…
        </Text>
      </View>
    );
  if (photos.length === 0)
    return (
      <View style={styles.status}>
        <Text variant="bodySmall" color="textSecondary" align="center">
          Que tal mostrar um pouco de você? Toque em + para adicionar sua primeira foto.
        </Text>
      </View>
    );
  return null;
}

export function ProfileContent({
  header,
  information,
  tab,
  onChangeTab,
  nickname,
  photos,
  photosError,
  retryingPhotos,
  onRetryPhotos,
  onPhotoError,
  onEditPhotos,
  bottomInset = true,
}: ProfileContentProps) {
  const tabs = (
    <UnderlineTabs
      options={TABS}
      value={tab}
      onChange={onChangeTab}
      accessibilityLabel="Conteúdo do perfil"
    />
  );
  const items: PhotoItem[] = [];
  // Sem a lista não dá para saber se ainda cabe foto: o "+" só entra depois que ela chega.
  if (tab === 'photos' && photos) {
    items.push(...photos.map((photo) => ({ type: 'photo' as const, photo })));
    if (photos.length < MAX_PROFILE_PHOTOS) items.push({ type: 'add' });
  }

  return (
    <Screen bottomInset={bottomInset}>
      <FlatList
        style={styles.grid}
        data={items}
        numColumns={3}
        keyExtractor={(item) => (item.type === 'photo' ? `photo-${item.photo.id}` : 'add')}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <View style={styles.inset}>{header}</View>
            {tabs}
          </>
        }
        ListFooterComponent={
          tab === 'information' ? (
            <View style={styles.inset}>{information}</View>
          ) : (
            <PhotosStatus
              photos={photos}
              photosError={photosError}
              retryingPhotos={retryingPhotos}
              onRetryPhotos={onRetryPhotos}
            />
          )
        }
        renderItem={({ item, index }) => (
          <View style={styles.cell}>
            {item.type === 'photo' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={photoLabel(index, photos?.length ?? 0)}
                onPress={onEditPhotos}
                style={({ pressed }) => pressed && styles.photoPressed}
              >
                {/* O botão já diz qual é a foto; a imagem não vira um segundo foco. */}
                <View importantForAccessibility="no-hide-descendants">
                  <Photo
                    uri={item.photo.uri}
                    headers={item.photo.headers}
                    cacheKey={item.photo.cacheKey}
                    onError={onPhotoError}
                    name={nickname}
                    radius="none"
                  />
                </View>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Adicionar foto"
                onPress={onEditPhotos}
                style={({ pressed }) => [styles.add, pressed && styles.addPressed]}
              >
                <Ionicons
                  name="add"
                  size={sizes.icon}
                  color={colors.textSecondary}
                  accessible={false}
                />
              </Pressable>
            )}
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { marginHorizontal: -spacing.screen },
  inset: { paddingHorizontal: spacing.screen },
  cell: { flex: 1, maxWidth: '33.333333%', padding: spacing.hairline },
  photoPressed: { opacity: motion.pressOpacity },
  add: {
    aspectRatio: 1,
    minHeight: sizes.touchTarget,
    minWidth: sizes.touchTarget,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPressed: { backgroundColor: colors.backgroundPressed },
  status: {
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
});
