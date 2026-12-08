import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { colors, sizes, spacing } from '../tokens';
import { Text } from './text';

export type LocationLabelProps = {
  city?: string | null;
};

/** Local em texto neutro, sem a aparência de opção selecionável de uma Tag. */
export function LocationLabel({ city }: LocationLabelProps) {
  if (!city?.trim()) return null;
  return (
    <View style={styles.location}>
      <Ionicons
        name="location-outline"
        size={sizes.iconSmall}
        color={colors.textSecondary}
        accessible={false}
        importantForAccessibility="no"
      />
      <Text color="textSecondary" align="center" style={styles.city}>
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
  city: { flexShrink: 1 },
});
