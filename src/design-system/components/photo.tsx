import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, sizes } from '../tokens';
import { Text } from './text';

export type PhotoProps = {
  name: string;
  uri?: string | null;
  blurred?: boolean;
  aspectRatio?: number;
  radius?: 'none' | 'card';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** Sem URL (ou com erro de carga), mantém apenas o placeholder neutro. */
export function Photo({
  name,
  uri,
  blurred = false,
  aspectRatio = 1,
  radius = 'card',
  style,
  accessibilityLabel,
}: PhotoProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const initial = name.trim().charAt(0).toLocaleUpperCase('pt-BR');
  const hasPhoto = !!uri && failedUri !== uri;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        accessibilityLabel ??
        `${hasPhoto ? (blurred ? 'Foto desfocada de' : 'Foto de') : 'Avatar de'} ${name}`
      }
      style={[styles.base, { aspectRatio, borderRadius: radii[radius] }, style]}
    >
      {hasPhoto ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          blurRadius={blurred ? sizes.photoBlur : undefined}
          recyclingKey={`${uri}:${blurred}`}
          onError={() => setFailedUri(uri)}
          accessible={false}
          importantForAccessibility="no"
        />
      ) : initial ? (
        <Text variant="heading" color="textSecondary" accessible={false}>
          {initial}
        </Text>
      ) : (
        <Ionicons
          name="person-outline"
          size={sizes.icon}
          color={colors.textSecondary}
          accessible={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
