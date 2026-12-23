import { StyleSheet, View } from 'react-native';

import { Avatar, LocationLabel, spacing, Text } from '@/design-system';
import type { ProfilePhoto } from '@/lib/photos';

type ProfileHeaderProps = {
  nickname: string;
  age?: number | null;
  city?: string | null;
  photo?: ProfilePhoto;
  onPhotoError?: () => void;
};

export function ProfileHeader({ nickname, age, city, photo, onPhotoError }: ProfileHeaderProps) {
  return (
    <View style={styles.header}>
      <Avatar
        name={nickname}
        uri={photo?.uri}
        headers={photo?.headers}
        cacheKey={photo?.cacheKey}
        onError={onPhotoError}
        size="lg"
        ring
      />
      <View style={styles.identity}>
        <Text variant="title" align="center" accessibilityRole="header">
          {nickname}
          {age != null ? `, ${age}` : ''}
        </Text>
        <LocationLabel city={city} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: spacing.md },
  identity: { gap: spacing.xxs, alignSelf: 'stretch' },
});
