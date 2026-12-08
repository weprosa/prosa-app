import { StyleSheet, View } from 'react-native';

import { SectionHeader, spacing, TagList, Text } from '@/design-system';
import type { Basic } from '@/lib/social';

type ProfileInformationProps = {
  about?: string | null;
  basics: readonly Basic[];
  ownProfile?: boolean;
  onEditBasics?: () => void;
  emptyMessage?: string;
};

export function ProfileInformation({
  about,
  basics,
  ownProfile,
  onEditBasics,
  emptyMessage,
}: ProfileInformationProps) {
  return (
    <View style={styles.content}>
      {!ownProfile && !about && basics.length === 0 ? (
        <Text color="textSecondary">{emptyMessage}</Text>
      ) : null}
      {about || ownProfile ? (
        <View style={styles.section}>
          {/* A API ainda não tem campo para editar o texto de Sobre mim. */}
          <SectionHeader title="Sobre mim" />
          <Text variant="reading" color={about ? 'text' : 'textSecondary'}>
            {about || 'Em breve, você vai poder contar um pouco mais sobre você aqui.'}
          </Text>
        </View>
      ) : null}
      {basics.length > 0 || ownProfile ? (
        <View style={styles.section}>
          <SectionHeader
            title="O básico"
            action={onEditBasics ? { onPress: onEditBasics } : undefined}
          />
          {basics.length > 0 ? (
            <TagList items={basics} />
          ) : (
            <Text color="textSecondary">
              Você ainda não preencheu suas preferências. Toque em Editar para começar.
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.lg, gap: spacing.lg },
  section: { gap: spacing.xs },
});
