import { useRef, useState } from 'react';
import { Alert, Linking, Platform, StyleSheet, View } from 'react-native';

import { Notice, PhotoSlot, showToast, spacing, TextButton } from '@/design-system';
import { OnboardingStep } from '@/features/onboarding/components/onboarding-step';
import { showOnboardingError } from '@/features/onboarding/onboarding-errors';
import { VISIBILITY_HREF } from '@/features/onboarding/steps';
import { useCompleteOnboardingStep } from '@/features/onboarding/use-onboarding';
import {
  MAX_PROFILE_PHOTOS,
  pickPhoto,
  useDeleteMyPhoto,
  useMyPhotos,
  useUploadMyPhoto,
} from '@/lib/photos';

const PHOTO_COLUMNS = 3;

export function PhotosStepScreen() {
  const photos = useMyPhotos();
  const uploadPhoto = useUploadMyPhoto();
  const deletePhoto = useDeleteMyPhoto();
  const completeStep = useCompleteOnboardingStep(VISIBILITY_HREF);
  const operating = useRef(false);
  const [operationActive, setOperationActive] = useState(false);
  const [uploadSlot, setUploadSlot] = useState<number | null>(null);
  const [blockedSource, setBlockedSource] = useState<'library' | 'camera' | null>(null);
  const orderedPhotos = [...(photos.data ?? [])].sort((a, b) => a.position - b.position);
  const slotsDisabled = photos.isPending || photos.isError || photos.isFetching || operationActive;

  async function addPhoto(index: number, source: 'library' | 'camera') {
    if (operating.current || slotsDisabled) return;
    operating.current = true;
    setOperationActive(true);
    try {
      const picked = await pickPhoto(source);
      setBlockedSource(picked === 'blocked' ? source : null);
      if (picked === 'blocked' || picked === null) return;
      setUploadSlot(index);
      await uploadPhoto.mutateAsync(picked);
    } catch (error) {
      showOnboardingError(error);
    } finally {
      setUploadSlot(null);
      setOperationActive(false);
      operating.current = false;
    }
  }

  function choosePhoto(index: number) {
    if (operating.current || slotsDisabled) return;
    if (Platform.OS === 'web') {
      void addPhoto(index, 'library');
      return;
    }
    Alert.alert('Adicionar foto', 'De onde você quer escolher sua foto?', [
      { text: 'Escolher da galeria', onPress: () => void addPhoto(index, 'library') },
      { text: 'Tirar foto', onPress: () => void addPhoto(index, 'camera') },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }

  async function removePhoto(id: string) {
    if (operating.current || slotsDisabled) return;
    operating.current = true;
    setOperationActive(true);
    try {
      await deletePhoto.mutateAsync(id);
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
    if (!operating.current) completeStep();
  }

  return (
    <OnboardingStep
      step="photos"
      title="Suas fotos"
      subtitle="Adicione até 6 fotos. Você decide quando e com quem deseja compartilhá-las."
      onContinue={continueStep}
      actionDisabled={operationActive}
      secondaryAction={{ label: 'Pular por agora', onPress: continueStep }}
    >
      {photos.isError ? (
        <View>
          <Notice message="Não foi possível carregar suas fotos. Confira sua internet e tente de novo." />
          <TextButton
            label="Tentar de novo"
            onPress={() => void photos.refetch()}
            disabled={photos.isFetching}
          />
        </View>
      ) : null}
      {blockedSource ? (
        <View>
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
      {/* A grade tem no máximo seis espaços fixos, sem uma lista ilimitada da API. */}
      <View style={styles.grid}>
        {Array.from({ length: Math.ceil(MAX_PROFILE_PHOTOS / PHOTO_COLUMNS) }, (_, row) => (
          <View key={row} style={styles.row}>
            {Array.from({ length: PHOTO_COLUMNS }, (_, column) => {
              const index = row * PHOTO_COLUMNS + column;
              if (index >= MAX_PROFILE_PHOTOS) return null;
              const photo = orderedPhotos[index];
              return (
                <View key={index} style={styles.slot}>
                  <PhotoSlot
                    name="você"
                    uri={photo?.uri}
                    badge={index === 0 ? 'Principal' : undefined}
                    busy={uploadSlot === index}
                    disabled={slotsDisabled}
                    addLabel={`Adicionar foto ${index + 1} de ${MAX_PROFILE_PHOTOS}`}
                    removeLabel={`Remover foto ${index + 1}`}
                    onAdd={() => choosePhoto(index)}
                    onRemove={photo ? () => void removePhoto(photo.id) : undefined}
                  />
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  grid: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  slot: { flex: 1 },
});
