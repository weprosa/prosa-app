import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { borderWidths, colors, radii, sizes, spacing } from '../tokens';
import { Photo } from './photo';

export type AvatarProps = {
  name: string;
  uri?: string | null;
  /** Repassados ao `Photo`: foto protegida por sessão e com URL que se renova. */
  headers?: Record<string, string>;
  cacheKey?: string;
  onError?: () => void;
  size?: 'sm' | 'md' | 'lg';
  ring?: boolean;
  blurred?: boolean;
  online?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const diameters = { sm: sizes.avatarSm, md: sizes.avatarMd, lg: sizes.avatarLg };

export function Avatar({
  name,
  uri,
  headers,
  cacheKey,
  onError,
  size = 'md',
  ring = false,
  blurred = false,
  online = false,
  style,
  accessibilityLabel,
}: AvatarProps) {
  return (
    <View style={[styles.root, { width: diameters[size], height: diameters[size] }, style]}>
      <View style={[styles.frame, ring && styles.ring]}>
        <Photo
          name={name}
          uri={uri}
          headers={headers}
          cacheKey={cacheKey}
          onError={onError}
          blurred={blurred}
          radius="none"
          style={styles.photo}
          accessibilityLabel={accessibilityLabel ?? `${name}${online ? ', online' : ''}`}
        />
      </View>
      {online ? <View style={styles.online} accessible={false} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexShrink: 0 },
  frame: { flex: 1, borderRadius: radii.pill, overflow: 'hidden' },
  ring: {
    borderWidth: borderWidths.emphasis,
    borderColor: colors.primary,
    padding: spacing.xxs,
    backgroundColor: colors.background,
  },
  photo: { flex: 1, width: '100%', borderRadius: radii.pill },
  online: {
    position: 'absolute',
    right: spacing.none,
    bottom: spacing.none,
    width: sizes.onlineIndicator,
    height: sizes.onlineIndicator,
    borderRadius: radii.pill,
    borderWidth: borderWidths.emphasis,
    borderColor: colors.background,
    backgroundColor: colors.online,
  },
});
