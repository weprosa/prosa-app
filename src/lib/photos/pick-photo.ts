import * as ImagePicker from 'expo-image-picker';

import { ensureCameraPermission, ensurePhotoLibraryPermission } from '@/lib/permissions';

import type { PickedPhoto } from './types';

export async function pickPhoto(
  source: 'library' | 'camera',
): Promise<PickedPhoto | 'blocked' | null> {
  const permission = await (source === 'camera'
    ? ensureCameraPermission()
    : ensurePhotoLibraryPermission());
  if (permission === 'blocked') return 'blocked';
  if (permission !== 'granted') return null;

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [3, 4],
    quality: 0.8,
  };
  const result = await (source === 'camera'
    ? ImagePicker.launchCameraAsync(options)
    : ImagePicker.launchImageLibraryAsync(options));
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;

  const uriFileName = asset.uri.split(/[?#]/)[0].split('/').pop();
  const mimeTypes: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    heic: 'image/heic',
    heif: 'image/heif',
    webp: 'image/webp',
  };
  const uriMimeType = mimeTypes[uriFileName?.split('.').pop()?.toLowerCase() ?? ''];
  const fileMimeType = mimeTypes[asset.fileName?.split('.').pop()?.toLowerCase() ?? ''];
  const mimeType = asset.mimeType || uriMimeType || fileMimeType || 'image/jpeg';
  const fileName =
    asset.fileName || (uriMimeType && uriFileName) || `photo.${mimeType.split('/')[1]}`;
  return { uri: asset.uri, mimeType, fileName };
}
