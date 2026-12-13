import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import {
  borderWidths,
  colors,
  LocationLabel,
  Photo,
  radii,
  sizes,
  spacing,
  Text,
} from '@/design-system';
import { ageFromBirthDate } from '@/features/onboarding/onboarding-options';
import type { ProfilePhoto } from '@/lib/photos';

type ProfilePreviewCardProps = {
  name: string;
  birthDate: string | null;
  city: string | null;
  photo?: ProfilePhoto;
  onPhotoError?: () => void;
  privatePhotos?: boolean;
};

/** Prévia decorativa do próprio perfil; o ChoiceCard comunica a escolha acessível. */
export function ProfilePreviewCard({
  name,
  birthDate,
  city,
  photo,
  onPhotoError,
  privatePhotos = false,
}: ProfilePreviewCardProps) {
  const initial = name.trim().charAt(0).toLocaleUpperCase('pt-BR');
  const age = birthDate ? ageFromBirthDate(birthDate) : null;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      pointerEvents="none"
      style={styles.card}
    >
      <View style={styles.portrait}>
        {privatePhotos ? (
          <View style={styles.privatePortrait}>
            <View style={styles.badge}>
              <Ionicons
                name="lock-closed"
                size={sizes.iconSmall}
                color={colors.textOnInverse}
                accessible={false}
              />
              <Text variant="badge" color="textOnInverse" style={styles.badgeText}>
                Fotos privadas
              </Text>
            </View>
            <View style={styles.initialArea}>
              <View style={styles.initialCircle}>
                <Text variant="title" color="textOnInverse">
                  {initial}
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <Photo
            name={name}
            uri={photo?.uri}
            headers={photo?.headers}
            cacheKey={photo?.cacheKey}
            onError={onPhotoError}
            radius="none"
            aspectRatio={sizes.photoSlotRatio}
            style={styles.photo}
          />
        )}
        {/* Nome e cidade sobre a imagem, numa faixa escura que garante o contraste. */}
        <View style={styles.identity}>
          {/* Nome longo encolhe com reticências; a idade fica sempre visível ao lado. */}
          <View style={styles.identityLine}>
            <Text variant="heading" color="textOnInverse" numberOfLines={1} style={styles.name}>
              {name}
            </Text>
            {age !== null ? (
              <Text variant="heading" color="textOnInverse" numberOfLines={1}>
                {`, ${age}`}
              </Text>
            ) : null}
          </View>
          <LocationLabel city={city} tone="inverse" align="start" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radii.field, overflow: 'hidden' },
  portrait: {
    aspectRatio: sizes.photoSlotRatio,
    minHeight: sizes.textArea,
    backgroundColor: colors.surfaceInverse,
    justifyContent: 'flex-end',
  },
  photo: { ...StyleSheet.absoluteFill },
  privatePortrait: {
    flex: 1,
    backgroundColor: colors.surfaceInverse,
    padding: spacing.xs,
    gap: spacing.xs,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xxs,
    padding: spacing.xxs,
    borderRadius: radii.pill,
    backgroundColor: colors.scrim,
  },
  badgeText: { flexShrink: 1 },
  initialArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  initialCircle: {
    width: sizes.avatarMd,
    minHeight: sizes.avatarMd,
    borderRadius: radii.pill,
    borderWidth: borderWidths.default,
    borderColor: colors.textOnInverse,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: { backgroundColor: colors.scrim, padding: spacing.xs, gap: spacing.hairline },
  identityLine: { flexDirection: 'row' },
  name: { flexShrink: 1 },
});
