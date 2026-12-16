import { router } from 'expo-router';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  ChevronLink,
  colors,
  elevation,
  InterestStamp,
  LocationLabel,
  motion,
  Photo,
  radii,
  sizes,
  spacing,
  Text,
} from '@/design-system';

import type { MatchSuggestion } from './suggestions-service';
import type { BeforeAdvance, HomeAction } from './use-home-deck';

const DISTANCE_RATIO = 0.28;
const VELOCITY_THRESHOLD = 800;
const ROTATION_DEGREES = 8;
const RETURN_SPRING = { damping: 20, stiffness: 220, reduceMotion: ReduceMotion.System };

type SuggestionCardProps = {
  person: MatchSuggestion;
  busy: boolean;
  preview?: boolean;
  onAction: (action: HomeAction, beforeAdvance?: BeforeAdvance) => Promise<boolean>;
};

export function SuggestionCard({ person, busy, preview = false, onAction }: SuggestionCardProps) {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const translation = useSharedValue(0);
  const opacity = useSharedValue(1);
  const committed = useSharedValue(false);
  const pressed = useSharedValue(0);
  const threshold = Math.min(width, sizes.contentMaxWidth) * DISTANCE_RATIO;

  function restore() {
    translation.set(withSpring(0, RETURN_SPRING));
    opacity.set(1);
    committed.set(false);
  }

  async function commit(action: HomeAction) {
    const advanced = await onAction(action, () => {
      if (reducedMotion) return Promise.resolve();
      return new Promise<void>((resolve) => {
        opacity.set(withTiming(0, { duration: motion.fast, reduceMotion: ReduceMotion.System }));
        translation.set(
          withTiming(
            action === 'interest' ? width : -width,
            {
              duration: motion.fast,
              easing: motion.easing.standard,
              reduceMotion: ReduceMotion.System,
            },
            () => {
              scheduleOnRN(resolve);
            },
          ),
        );
      });
    });
    if (!advanced) restore();
  }

  function openProfile() {
    if (busy || committed.get()) return;
    router.push({
      pathname: '/person/[id]',
      params: {
        id: person.profile_id,
        nickname: person.nickname,
        age: person.age,
        city: person.city ?? '',
      },
    });
  }

  const pan = Gesture.Pan()
    .enabled(!busy && !preview)
    .maxPointers(1)
    .activeOffsetX([-spacing.sm, spacing.sm])
    .failOffsetY([-spacing.md, spacing.md])
    .onBegin(() => {
      if (!committed.get()) cancelAnimation(translation);
    })
    .onUpdate((event) => {
      if (!committed.get()) translation.set(event.translationX);
    })
    .onEnd((event) => {
      if (committed.get()) return;
      const fast =
        Math.abs(event.velocityX) >= VELOCITY_THRESHOLD &&
        Math.abs(event.translationX) >= spacing.xxl &&
        Math.sign(event.velocityX) === Math.sign(event.translationX);
      if (Math.abs(event.translationX) >= threshold || fast) {
        committed.set(true);
        scheduleOnRN(commit, event.translationX > 0 ? 'interest' : 'pass');
      }
    })
    .onFinalize(() => {
      if (!committed.get()) translation.set(withSpring(0, RETURN_SPRING));
    });

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.get() * (reducedMotion ? 1 - pressed.get() * (1 - motion.pressOpacity) : 1),
    transform: [
      { translateX: translation.get() },
      { translateY: preview ? spacing.md : spacing.none },
      { rotate: `${reducedMotion ? 0 : (translation.get() / width) * ROTATION_DEGREES}deg` },
      {
        scale: preview
          ? motion.enterScale
          : reducedMotion
            ? 1
            : 1 - pressed.get() * (1 - motion.pressScale.card),
      },
    ],
  }));
  const interestStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, translation.get() / threshold)),
  }));
  const passStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, -translation.get() / threshold)),
  }));

  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <Animated.View
        pointerEvents={preview ? 'none' : 'auto'}
        accessibilityElementsHidden={preview}
        importantForAccessibility={preview ? 'no-hide-descendants' : 'auto'}
        style={[styles.card, cardStyle]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${person.nickname}, ${person.age} anos. Ver perfil`}
          accessibilityHint="Também há ações para Quero conhecer e Passar"
          accessibilityState={{ disabled: busy, busy }}
          accessibilityActions={[
            { name: 'interest', label: 'Quero conhecer' },
            { name: 'pass', label: 'Passar' },
            { name: 'activate', label: 'Ver perfil' },
          ]}
          onAccessibilityAction={(event) => {
            if (busy) return;
            const action = event.nativeEvent.actionName;
            if (action === 'activate') openProfile();
            if (action === 'interest' || action === 'pass') void onAction(action);
          }}
          disabled={busy}
          onPress={openProfile}
          onPressIn={() =>
            pressed.set(
              withTiming(1, {
                duration: motion.instant,
                easing: motion.easing.standard,
                reduceMotion: ReduceMotion.System,
              }),
            )
          }
          onPressOut={() =>
            pressed.set(
              withTiming(0, {
                duration: motion.fast,
                easing: motion.easing.standard,
                reduceMotion: ReduceMotion.System,
              }),
            )
          }
          style={styles.profile}
        >
          <Photo
            name={person.nickname}
            blurred
            aspectRatio={sizes.cardPhotoRatio}
            style={styles.photo}
          />
          <View style={styles.details}>
            <Text variant="title">
              {person.nickname}, {person.age}
            </Text>
            <LocationLabel
              city={person.city?.trim() || `a ${person.distance_km.toLocaleString('pt-BR')} km`}
              align="start"
            />
          </View>
        </Pressable>
        <View style={styles.link}>
          <ChevronLink
            label="Ver perfil completo"
            accessibilityLabel={`Ver perfil completo de ${person.nickname}`}
            disabled={busy}
            onPress={openProfile}
          />
        </View>
        <View
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.stamps}
        >
          <Animated.View style={[styles.stamp, interestStyle]}>
            <InterestStamp intent="interest" />
          </Animated.View>
          <Animated.View style={[styles.stamp, styles.passStamp, passStyle]}>
            <InterestStamp intent="pass" />
          </Animated.View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    flexShrink: 1,
    minHeight: sizes.touchTarget,
    backgroundColor: colors.background,
    borderRadius: radii.card,
    padding: spacing.sm,
    ...elevation.card,
  },
  profile: { flexShrink: 1, minHeight: sizes.touchTarget },
  photo: { flexShrink: 1, minHeight: sizes.touchTarget },
  details: { padding: spacing.sm, paddingTop: spacing.md, gap: spacing.xs },
  link: { alignItems: 'flex-start', paddingHorizontal: spacing.xxs },
  stamps: { ...StyleSheet.absoluteFill, top: spacing.lg, left: spacing.lg, right: spacing.lg },
  stamp: { position: 'absolute', top: spacing.none, left: spacing.none, maxWidth: '100%' },
  passStamp: { left: 'auto', right: spacing.none },
});
