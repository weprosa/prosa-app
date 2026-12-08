import { StyleSheet, View } from 'react-native';

import { spacing } from '../tokens';
import { Badge } from './badge';
import { Text } from './text';

export type ConnectionPointProps = { text: string };

export function ConnectionPoint({ text }: ConnectionPointProps) {
  return (
    <View style={styles.container}>
      <View style={styles.heading}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Badge dot />
        </View>
        <Text variant="eyebrow" color="link">
          Ponto de conexão
        </Text>
      </View>
      <Text variant="quote">“{text}”</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
