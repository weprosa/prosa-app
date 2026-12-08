import type { ViewStyle } from 'react-native';

import { colors } from './colors';

/** Sombra reservada aos cards de sugestão e ponto de conexão. */
export const elevation = {
  card: {
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
} as const satisfies Record<string, ViewStyle>;
