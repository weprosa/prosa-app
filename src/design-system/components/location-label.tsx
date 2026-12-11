import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { colors, sizes, spacing } from '../tokens';
import { Text } from './text';

export type LocationLabelProps = {
  city?: string | null;
  /** `inverse`: texto claro sobre foto ou fundo escuro, com o tamanho de legenda. */
  tone?: 'default' | 'inverse';
  align?: 'center' | 'start';
};

/** Local em texto neutro, sem a aparência de opção selecionável de uma Tag. */
export function LocationLabel({ city, tone = 'default', align = 'center' }: LocationLabelProps) {
  if (!city?.trim()) return null;
  const inverse = tone === 'inverse';
  return (
    <View style={[styles.location, align === 'start' && styles.start]}>
      <Ionicons
        name="location-outline"
        size={sizes.iconSmall}
        color={inverse ? colors.textOnInverse : colors.textSecondary}
        accessible={false}
        importantForAccessibility="no"
      />
      <Text
        variant={inverse ? 'caption' : 'body'}
        color={inverse ? 'textOnInverse' : 'textSecondary'}
        align={align === 'start' ? 'left' : 'center'}
        numberOfLines={inverse ? 1 : undefined}
        style={styles.city}
      >
        {city}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  location: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xxs,
  },
  start: { justifyContent: 'flex-start' },
  city: { flexShrink: 1 },
});
