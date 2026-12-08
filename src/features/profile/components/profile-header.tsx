import { StyleSheet, View } from 'react-native';

import { Avatar, LocationLabel, spacing, Text } from '@/design-system';

type ProfileHeaderProps = {
  nickname: string;
  age?: number | null;
  city?: string | null;
  photoUrl?: string | null;
  blurred?: boolean;
};

export function ProfileHeader({ nickname, age, city, photoUrl, blurred }: ProfileHeaderProps) {
  return (
    <View style={styles.header}>
      <Avatar name={nickname} uri={photoUrl} size="lg" ring blurred={blurred} />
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
