import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { Alert, Linking, Platform, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  FadeIn,
  LayoutAnimationConfig,
  LinearTransition,
  ReduceMotion,
} from 'react-native-reanimated';

import { motion, Notice, PhotoSlot, showToast, spacing, TextButton } from '@/design-system';
import { OnboardingStep } from '@/features/onboarding/components/onboarding-step';
import { showOnboardingError } from '@/features/onboarding/onboarding-errors';
import { VISIBILITY_HREF } from '@/features/onboarding/steps';
import {
  useCompleteOnboardingStep,
  useIsEditingOnboarding,
} from '@/features/onboarding/use-onboarding';
import {
  MAX_PROFILE_PHOTOS,
  pickPhoto,
  useDeleteMyPhoto,
  useMyPhotos,
  useReloadExpiredPhotos,
  useUploadMyPhoto,
} from '@/lib/photos';

const PHOTO_COLUMNS = 3;
const GRID_GAP = spacing.sm;

// Quando uma foto sai, ela some na hora e as seguintes deslizam para a vaga (a próxima vira
// principal); o selo "Principal" está dentro do espaço e acompanha a foto. A foto nova entra
// dentro do próprio espaço (PhotoSlot `animateIn`), sobre o fundo dele, sem piscar em branco.
// O espaço vazio que surge no fim da grade entra por fade.
const slotLayout = LinearTransition.duration(motion.fast).reduceMotion(ReduceMotion.System);
const emptySlotEntering = FadeIn.duration(motion.fast).reduceMotion(ReduceMotion.System);

function positionLabel(index: number) {
  return index === 0 ? 'Foto principal' : `Foto ${index + 1} de ${MAX_PROFILE_PHOTOS}`;
}

function lowerFirst(label: string) {
  return label.charAt(0).toLocaleLowerCase('pt-BR') + label.slice(1);
}

function lightHaptic() {
  // Sem suporte (web, simulador), o háptico só não acontece.
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

export function PhotosStepScreen() {
  const isEditing = useIsEditingOnboarding();
  const photos = useMyPhotos();
  const uploadPhoto = useUploadMyPhoto();
  const deletePhoto = useDeleteMyPhoto();
  const reloadPhotos = useReloadExpiredPhotos();
  const { completeStep, navigating } = useCompleteOnboardingStep(VISIBILITY_HREF);
  const operating = useRef(false);
  const [operationActive, setOperationActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [blockedSource, setBlockedSource] = useState<'library' | 'camera' | null>(null);
  const [gridWidth, setGridWidth] = useState(0);
  // Fotos que já estavam aqui quando a tela abriu aparecem sem animar; as outras entram.
  const [initialPhotoIds] = useState(() => new Set((photos.data ?? []).map((photo) => photo.id)));
  const orderedPhotos = [...(photos.data ?? [])].sort((a, b) => a.position - b.position);
  const nextIndex = orderedPhotos.length;
  const full = nextIndex >= MAX_PROFILE_PHOTOS;
  const slotsDisabled = photos.isPending || photos.isError || photos.isFetching || operationActive;
  // Largura exata de cada coluna: a grade é uma lista única para a foto poder mudar de linha.
  const slotWidth =
    gridWidth > 0
      ? Math.floor((gridWidth - GRID_GAP * (PHOTO_COLUMNS - 1)) / PHOTO_COLUMNS)
      : undefined;

  function onGridLayout(event: LayoutChangeEvent) {
    setGridWidth(event.nativeEvent.layout.width);
  }

  async function addPhoto(source: 'library' | 'camera') {
    if (operating.current || slotsDisabled) return;
    operating.current = true;
    setOperationActive(true);
    // Liga antes de abrir o seletor: ele cobre a tela, e na volta o recorte de uma foto grande
    // ainda leva alguns segundos para chegar. O espaço mostra que o app está trabalhando.
    setUploading(true);
    try {
      const picked = await pickPhoto(source);
      setBlockedSource(picked === 'blocked' ? source : null);
      if (picked === 'blocked' || picked === null) return;
      if ('status' in picked) {
        showToast({ tone: 'error', title: picked.message });
        return;
      }
      await uploadPhoto.mutateAsync(picked);
      lightHaptic();
    } catch (error) {
      showOnboardingError(error);
    } finally {
      setUploading(false);
      setOperationActive(false);
      operating.current = false;
    }
  }

  function choosePhoto() {
    if (operating.current || slotsDisabled || full) return;
    if (Platform.OS === 'web') {
      void addPhoto('library');
      return;
    }
    Alert.alert('Adicionar foto', 'De onde você quer escolher sua foto?', [
      { text: 'Escolher da galeria', onPress: () => void addPhoto('library') },
      { text: 'Tirar foto', onPress: () => void addPhoto('camera') },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }

  async function removePhoto(id: string) {
    if (operating.current || slotsDisabled) return;
    operating.current = true;
    setOperationActive(true);
    try {
      await deletePhoto.mutateAsync(id);
      lightHaptic();
    } catch (error) {
      showOnboardingError(error);
    } finally {
      setOperationActive(false);
      operating.current = false;
    }
  }

  async function openPhotoSettings() {
    try {
      await Linking.openSettings();
    } catch {
      showToast({
        tone: 'error',
        title: 'Abra as configurações do aparelho para permitir o acesso à câmera ou às fotos.',
      });
    }
  }

  function continueStep() {
    // Toque duplo: o hook só navega uma vez e libera de novo quando a tela recupera o foco.
    if (operating.current || navigating) return;
    completeStep();
  }

  const slotStyle = slotWidth === undefined ? styles.slotFallback : { width: slotWidth };

  return (
    <OnboardingStep
      step="photos"
      title="Suas fotos"
      subtitle="Adicione até 6 fotos. Você decide quando e com quem deseja compartilhá-las."
      onContinue={continueStep}
      // Em edição, cada foto já foi salva ao adicionar ou remover: não há o que "Salvar".
      actionLabel={isEditing ? 'Concluir' : undefined}
      actionDisabled={operationActive}
      loading={navigating}
      secondaryAction={{ label: 'Pular por agora', onPress: continueStep }}
    >
      {photos.isError ? (
        <View style={styles.notice}>
          <Notice message="Não foi possível carregar suas fotos. Confira sua internet e tente de novo." />
          <TextButton
            label="Tentar de novo"
            onPress={() => void photos.refetch()}
            disabled={photos.isFetching}
          />
        </View>
      ) : null}
      {blockedSource ? (
        <View style={styles.notice}>
          <Notice
            icon={blockedSource === 'camera' ? 'camera-outline' : 'images-outline'}
            message={
              Platform.OS === 'web'
                ? 'Acesso às fotos bloqueado. Você pode liberar nas configurações do navegador.'
                : blockedSource === 'camera'
                  ? 'Acesso à câmera bloqueado. Você pode liberar nas configurações do aparelho.'
                  : 'Acesso às fotos bloqueado. Você pode liberar nas configurações do aparelho.'
            }
          />
          {Platform.OS !== 'web' ? (
            <TextButton label="Abrir configurações" onPress={() => void openPhotoSettings()} />
          ) : null}
        </View>
      ) : null}
      {/*
        A grade tem no máximo seis espaços fixos, sem uma lista ilimitada da API.
        Na montagem não há entrada por espaço: a transição da pilha já traz a etapa.
      */}
      <LayoutAnimationConfig skipEntering>
        <View style={styles.grid} onLayout={onGridLayout}>
          {orderedPhotos.slice(0, MAX_PROFILE_PHOTOS).map((photo, index) => (
            <Animated.View key={photo.id} layout={slotLayout} style={slotStyle}>
              <PhotoSlot
                animateIn={!initialPhotoIds.has(photo.id)}
                accessibilityLabel={positionLabel(index)}
                name="você"
                uri={photo.uri}
                headers={photo.headers}
                cacheKey={photo.cacheKey}
                onPhotoError={reloadPhotos}
                badge={index === 0 ? 'Principal' : undefined}
                disabled={slotsDisabled}
                removeLabel={`Remover ${lowerFirst(positionLabel(index))}`}
                onRemove={() => void removePhoto(photo.id)}
              />
            </Animated.View>
          ))}
          {Array.from({ length: Math.max(MAX_PROFILE_PHOTOS - nextIndex, 0) }, (_, offset) => (
            // Qualquer espaço vazio adiciona, mas a foto sempre entra na próxima posição
            // livre: o envio aparece ali e o rótulo diz onde ela vai ficar.
            <Animated.View
              key={`empty-${nextIndex + offset}`}
              layout={slotLayout}
              entering={emptySlotEntering}
              style={slotStyle}
            >
              <PhotoSlot
                name="você"
                busy={uploading && offset === 0}
                disabled={slotsDisabled}
                addLabel={`Adicionar ${lowerFirst(positionLabel(nextIndex))}`}
                onAdd={choosePhoto}
              />
            </Animated.View>
          ))}
        </View>
      </LayoutAnimationConfig>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  notice: { gap: spacing.xxs },
  // Respiro extra acima da grade, como no Figma: as fotos são o assunto da etapa.
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP, marginTop: spacing.md },
  // Só no primeiro quadro, antes de medir a grade.
  slotFallback: { flexBasis: '30%', flexGrow: 1 },
});
