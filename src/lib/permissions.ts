import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

/**
 * `blocked`: a pessoa negou e o sistema não mostra mais o diálogo. A tela deve
 * explicar e oferecer `Linking.openSettings()`.
 */
export type PermissionResult = 'granted' | 'denied' | 'blocked';

type PermissionResponse = { granted: boolean; canAskAgain: boolean };

async function ensure(
  get: () => Promise<PermissionResponse>,
  request: () => Promise<PermissionResponse>,
  { alwaysRequest = false } = {},
): Promise<PermissionResult> {
  const current = await get();
  if (current.granted) return 'granted';
  if (!current.canAskAgain && !alwaysRequest) return 'blocked';

  const next = await request();
  if (next.granted) return 'granted';
  return next.canAskAgain ? 'denied' : 'blocked';
}

// Peça cada permissão no momento do uso, depois de a tela explicar o porquê, e
// nunca na abertura do app (docs/adr/0006).

/**
 * Localização só com o app em uso. Segundo plano está fora do MVP.
 *
 * Pede mesmo com `canAskAgain` false: no Android, o Expo só atualiza esse valor num pedido, e a
 * pessoa pode ter trocado para "Perguntar sempre" nos Ajustes. Bloqueada de verdade, o sistema
 * responde sem mostrar o diálogo.
 */
export const ensureLocationPermission = () =>
  ensure(Location.getForegroundPermissionsAsync, Location.requestForegroundPermissionsAsync, {
    alwaysRequest: true,
  });

/** Só consulta, sem mostrar diálogo: serve para reconferir ao voltar das configurações. */
export async function checkLocationPermission(): Promise<PermissionResult> {
  const current = await Location.getForegroundPermissionsAsync();
  if (current.granted) return 'granted';
  return current.canAskAgain ? 'denied' : 'blocked';
}

export const ensureCameraPermission = () =>
  ensure(ImagePicker.getCameraPermissionsAsync, ImagePicker.requestCameraPermissionsAsync);

export const ensurePhotoLibraryPermission = () =>
  ensure(
    () => ImagePicker.getMediaLibraryPermissionsAsync(),
    () => ImagePicker.requestMediaLibraryPermissionsAsync(),
  );

/** iOS pede microfone e reconhecimento de fala; Android pede só microfone (ADR 0012). */
export const ensureSpeechPermission = () =>
  ensure(
    ExpoSpeechRecognitionModule.getPermissionsAsync,
    ExpoSpeechRecognitionModule.requestPermissionsAsync,
  );
