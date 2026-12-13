import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { borderWidths, colors, motion, radii, sizes, spacing } from '../tokens';
import { Appear, usePressFeedback } from './motion-primitives';
import { Photo } from './photo';
import { Text } from './text';

export type PhotoSlotProps = {
  name: string;
  uri?: string | null;
  /** Repassados ao `Photo`: foto protegida por sessão e com URL que se renova. */
  headers?: Record<string, string>;
  cacheKey?: string;
  onPhotoError?: () => void;
  badge?: string;
  busy?: boolean;
  onAdd?: () => void;
  onRemove?: () => void;
  addLabel?: string;
  removeLabel?: string;
  disabled?: boolean;
  /** Rótulo acessível do espaço preenchido (ex.: “Foto principal”). Padrão: o do `Photo`. */
  accessibilityLabel?: string;
  /**
   * A foto entra com fade e escala mesmo que o espaço já monte com ela (ex.: a tela troca
   * o espaço vazio por um preenchido quando o envio termina). Padrão: só anima a foto que
   * chega depois da montagem.
   */
  animateIn?: boolean;
};

/** Espaço de foto do próprio usuário: adicionar, acompanhar upload ou remover. */
export function PhotoSlot({
  name,
  uri,
  headers,
  cacheKey,
  onPhotoError,
  badge,
  busy = false,
  onAdd,
  onRemove,
  addLabel = 'Adicionar foto',
  removeLabel,
  disabled = false,
  accessibilityLabel,
  animateIn = false,
}: PhotoSlotProps) {
  const inactive = disabled || busy;
  // Foto que já estava aqui quando o espaço montou aparece sem animar; as novas entram.
  // Com `cacheKey`, uma URL renovada da mesma foto não conta como foto nova.
  const photoKey = cacheKey ?? uri;
  const [initialKey] = useState(photoKey);
  const removePress = usePressFeedback(motion.pressScale.icon);
  const addPress = usePressFeedback(motion.pressScale.card);
  const canAdd = !inactive && !!onAdd;

  return (
    <View style={[styles.container, uri ? styles.filled : null]}>
      {uri ? (
        <Appear
          key={photoKey}
          animate={animateIn || photoKey !== initialKey}
          scaleFrom={motion.enterScale}
          style={styles.fill}
        >
          <Photo
            name={name}
            uri={uri}
            headers={headers}
            cacheKey={cacheKey}
            onError={onPhotoError}
            aspectRatio={sizes.photoSlotRatio}
            accessibilityLabel={accessibilityLabel}
            style={styles.fill}
          />
        </Appear>
      ) : (
        // O espaço vazio inteiro encolhe ao pressionar, com fundo e contorno juntos.
        <Animated.View style={[styles.fill, addPress.style]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={addLabel}
            accessibilityState={{ disabled: !canAdd, busy }}
            disabled={!canAdd}
            onPress={onAdd}
            onPressIn={addPress.onPressIn}
            onPressOut={addPress.onPressOut}
            style={styles.empty}
          >
            <Ionicons
              name="add"
              size={sizes.icon}
              color={colors.textSecondary}
              accessible={false}
              importantForAccessibility="no"
            />
          </Pressable>
        </Animated.View>
      )}
      {uri && badge ? (
        <View pointerEvents="none" style={styles.badgePosition}>
          <View style={styles.badge}>
            <Text variant="badge" color="textOnInverse">
              {badge}
            </Text>
          </View>
        </View>
      ) : null}
      {uri && onRemove ? (
        <Pressable
          accessibilityRole="button"
          // Rótulo da tela vale como está (ela já diz qual foto); o padrão nomeia pessoa e selo.
          accessibilityLabel={removeLabel ?? `Remover foto de ${name}${badge ? `, ${badge}` : ''}`}
          accessibilityState={{ disabled: inactive, busy }}
          disabled={inactive}
          onPress={onRemove}
          onPressIn={removePress.onPressIn}
          onPressOut={removePress.onPressOut}
          hitSlop={spacing.xs}
          style={styles.removeTarget}
        >
          <Animated.View style={[styles.removeButton, removePress.style]}>
            <Ionicons
              name="close"
              size={sizes.iconSmall}
              color={colors.textOnInverse}
              accessible={false}
              importantForAccessibility="no"
            />
          </Animated.View>
        </Pressable>
      ) : null}
      {busy ? (
        <Appear pointerEvents="none" duration={motion.fast} style={styles.busy}>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`Enviando foto de ${name}`}
            accessibilityState={{ busy: true }}
            accessibilityLiveRegion="polite"
            style={styles.busyContent}
          >
            <ActivityIndicator color={colors.textOnInverse} />
            <Text variant="caption" color="textOnInverse" align="center">
              Enviando
            </Text>
          </View>
        </Appear>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    minWidth: sizes.touchTarget,
    minHeight: sizes.touchTarget,
    aspectRatio: sizes.photoSlotRatio,
    borderRadius: radii.card,
  },
  // Fundo de espera enquanto a imagem carrega; o vazio desenha o próprio fundo.
  filled: { backgroundColor: colors.surface },
  fill: { ...StyleSheet.absoluteFill },
  empty: {
    ...StyleSheet.absoluteFill,
    borderRadius: radii.card,
    borderWidth: borderWidths.default,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeTarget: {
    position: 'absolute',
    top: spacing.none,
    right: spacing.none,
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButton: {
    width: sizes.photoRemoveButton,
    height: sizes.photoRemoveButton,
    borderRadius: radii.pill,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePosition: {
    position: 'absolute',
    bottom: spacing.xs,
    left: spacing.xs,
    right: spacing.xs,
    alignItems: 'flex-start',
  },
  badge: {
    maxWidth: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.scrim,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
  },
  busy: {
    ...StyleSheet.absoluteFill,
    borderRadius: radii.card,
    backgroundColor: colors.scrim,
  },
  busyContent: {
    flex: 1,
    gap: spacing.xxs,
    padding: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
