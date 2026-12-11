import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, sizes, spacing } from '../tokens';

export type ScreenProps = {
  children: ReactNode;
  /** Use em telas com formulário: rola e desvia do teclado. */
  scroll?: boolean;
  /** Desative dentro de abas, cuja barra já reserva a safe area inferior. */
  bottomInset?: boolean;
};

/** Moldura de toda tela: fundo, safe area, margem lateral e largura máxima. */
export function Screen({ children, scroll = false, bottomInset = true }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top + spacing.md,
    paddingBottom: (bottomInset ? insets.bottom : spacing.none) + spacing.lg,
  };

  if (!scroll) {
    return (
      <View style={[styles.root, padding]}>
        <View style={styles.content}>{children}</View>
      </View>
    );
  }

  // A safe area de cima fica fora da rolagem: o conteúdo rolado é cortado abaixo da barra
  // de status, em vez de passar por baixo dos ícones do sistema (Android de ponta a ponta).
  return (
    <KeyboardAvoidingView style={[styles.root, { paddingTop: insets.top }]} behavior="padding">
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: spacing.md, paddingBottom: padding.paddingBottom },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scrollContent: { flexGrow: 1 },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: sizes.contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.screen,
  },
});
