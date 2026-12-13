import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, sizes } from '../tokens';
import { Text } from './text';

export type PhotoProps = {
  name: string;
  uri?: string | null;
  /**
   * Cabeçalhos da requisição (ex.: `Authorization` de foto protegida). Com eles, a imagem
   * fica só no cache em memória, nunca em disco.
   */
  headers?: Record<string, string>;
  /** Chave estável da imagem quando a URL muda a cada pedido (URL assinada). */
  cacheKey?: string;
  /** A imagem não carregou (ex.: URL vencida). O placeholder já aparece sozinho. */
  onError?: () => void;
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
  headers,
  cacheKey,
  onError,
  blurred = false,
  aspectRatio = 1,
  radius = 'card',
  style,
  accessibilityLabel,
}: PhotoProps) {
  // Uma falha vale para a URL e os cabeçalhos daquela tentativa: um token renovado com a
  // mesma URL tenta de novo.
  const attempt = `${uri ?? ''}#${headers ? Object.values(headers).join(',') : ''}`;
  const [failedAttempt, setFailedAttempt] = useState<string | null>(null);
  const initial = name.trim().charAt(0).toLocaleUpperCase('pt-BR');
  const hasPhoto = !!uri && failedAttempt !== attempt;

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
          source={{ uri, headers, cacheKey }}
          cachePolicy={headers ? 'memory' : undefined}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          blurRadius={blurred ? sizes.photoBlur : undefined}
          recyclingKey={`${cacheKey ?? uri}:${blurred}`}
          onError={() => {
            setFailedAttempt(attempt);
            onError?.();
          }}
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
