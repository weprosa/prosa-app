import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import {
  colors,
  Photo,
  Screen,
  sizes,
  spacing,
  Text,
  UnderlineTabs,
  type UnderlineTabOption,
} from '@/design-system';
import type { MyPhoto } from '@/lib/social';

export type ProfileTab = 'photos' | 'information';
const TABS: readonly UnderlineTabOption<ProfileTab>[] = [
  { value: 'photos', label: 'Fotos', icon: 'grid-outline' },
  { value: 'information', label: 'Informações', icon: 'reorder-three-outline' },
];
type PhotoItem = { type: 'photo'; photo: MyPhoto } | { type: 'add'; id: string };
type ProfileContentProps = {
  header: ReactNode;
  information: ReactNode;
  tab: ProfileTab;
  onChangeTab: (tab: ProfileTab) => void;
  nickname: string;
  photos: readonly MyPhoto[];
  photosMessage: string;
  photosLocked?: boolean;
  onAddPhoto?: () => void;
  bottomInset?: boolean;
};

export function ProfileContent({
  header,
  information,
  tab,
  onChangeTab,
  nickname,
  photos,
  photosMessage,
  photosLocked,
  onAddPhoto,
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
  const items: PhotoItem[] =
    tab === 'photos' && !photosLocked ? photos.map((photo) => ({ type: 'photo', photo })) : [];
  if (tab === 'photos' && onAddPhoto && !photosLocked) items.push({ type: 'add', id: 'add' });

  return (
    <Screen bottomInset={bottomInset}>
      <FlatList
        style={styles.grid}
        data={items}
        numColumns={3}
        keyExtractor={(item) => (item.type === 'photo' ? `photo-${item.photo.id}` : item.id)}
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
          ) : photosLocked || photos.length === 0 ? (
            <View style={styles.help}>
              <Text variant="bodySmall" color="textSecondary" align="center">
                {photosMessage}
              </Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <View style={styles.cell}>
            {item.type === 'photo' ? (
              <Photo uri={item.photo.uri} name={nickname} radius="none" />
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Adicionar foto"
                onPress={onAddPhoto}
                style={({ pressed }) => [styles.add, pressed && styles.pressed]}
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
  add: {
    aspectRatio: 1,
    minHeight: sizes.touchTarget,
    minWidth: sizes.touchTarget,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.backgroundPressed },
  help: { paddingHorizontal: spacing.screen, paddingVertical: spacing.md },
});
