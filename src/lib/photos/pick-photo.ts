import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { ensureCameraPermission, ensurePhotoLibraryPermission } from '@/lib/permissions';
import type { PickPhotoResult } from '@/lib/photos/types';

export type { PickPhotoResult } from '@/lib/photos/types';

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const MAX_PHOTO_EDGE = 1600;
const PHOTO_JPEG_QUALITY = 0.8;
const MIME_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
  heif: 'image/heif',
  webp: 'image/webp',
};
const ALLOWED_MIME_TYPES = new Set(Object.values(MIME_TYPES));

export async function pickPhoto(source: 'library' | 'camera'): Promise<PickPhotoResult> {
  const permission = await (source === 'camera'
    ? ensureCameraPermission()
    : ensurePhotoLibraryPermission());
  if (permission === 'blocked') return 'blocked';
  if (permission !== 'granted') return null;

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [3, 4],
    quality: PHOTO_JPEG_QUALITY,
  };
  const result = await (source === 'camera'
    ? ImagePicker.launchCameraAsync(options)
    : ImagePicker.launchImageLibraryAsync(options));
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;

  const uriFileName = asset.uri.split(/[?#]/)[0].split('/').pop();
  // Na web, os formatos decodificáveis dependem do navegador; preservamos as validações.
  if (Platform.OS !== 'web') {
    let jpegUri: string;
    try {
      const context = ImageManipulator.manipulate(asset.uri);
      try {
        const { width, height } = asset;
        const hasDimensions =
          Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0;
        // Sem dimensões confiáveis, só converte: redimensionar às cegas poderia ampliar a foto.
        if (hasDimensions && Math.max(width, height) > MAX_PHOTO_EDGE) {
          // Só reduz o lado maior; o manipulador preserva a proporção.
          context.resize(width >= height ? { width: MAX_PHOTO_EDGE } : { height: MAX_PHOTO_EDGE });
        }
        const image = await context.renderAsync();
        try {
          const jpeg = await image.saveAsync({
            format: SaveFormat.JPEG,
            compress: PHOTO_JPEG_QUALITY,
          });
          jpegUri = jpeg.uri;
        } finally {
          image.release();
        }
      } finally {
        context.release();
      }
    } catch {
      return {
        status: 'invalid',
        reason: 'unsupported-format',
        message: 'Não foi possível preparar essa foto. Escolha outra foto ou tire uma nova.',
      };
    }

    // Um JPEG de até 1600 px fica bem abaixo dos 10 MB; o limite vale para o original só na web.
    const baseName = (asset.fileName || uriFileName || 'photo').replace(/\.[^.]*$/, '');
    return { uri: jpegUri, mimeType: 'image/jpeg', fileName: `${baseName || 'photo'}.jpg` };
  }

  const fileSize = asset.fileSize ?? asset.file?.size;
  if (fileSize !== undefined && fileSize > MAX_PHOTO_BYTES) {
    return {
      status: 'invalid',
      reason: 'too-large',
      message: 'Essa foto é muito grande. Escolha uma de até 10 MB.',
    };
  }

  const uriMimeType = MIME_TYPES[uriFileName?.split('.').pop()?.toLowerCase() ?? ''];
  const fileMimeType = MIME_TYPES[asset.fileName?.split('.').pop()?.toLowerCase() ?? ''];
  const mimeType = asset.mimeType?.trim().toLowerCase() || uriMimeType || fileMimeType;
  if (!mimeType || !ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      status: 'invalid',
      reason: 'unsupported-format',
      message: 'Esse formato de foto não é aceito. Escolha uma foto JPEG, PNG, HEIC, HEIF ou WebP.',
    };
  }
  const fileName =
    asset.fileName || (uriMimeType && uriFileName) || `photo.${mimeType.split('/')[1]}`;
  return { uri: asset.uri, mimeType, fileName };
}
