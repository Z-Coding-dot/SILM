import type { Crop } from '../../components/PhotoCrop';
import type { ImagePickerAsset } from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';
import { request } from './client';

type Purpose = 'avatar' | 'post' | 'story' | 'cover' | 'chat';
export async function uploadImage(asset: ImagePickerAsset, purpose: Purpose, crop?: Crop) {
  const body = new FormData();
  body.append('purpose', purpose);
  if (
    !crop &&
    Platform.OS === 'web' &&
    asset.file &&
    ['image/jpeg', 'image/webp', 'image/png'].includes(asset.file.type) &&
    asset.file.size <= 5242880
  ) {
    body.append('file', asset.file, asset.file.name);
  } else {
    const context = ImageManipulator.manipulate(asset.uri);
    const max = purpose === 'avatar' ? 1024 : 2048;
    try {
      if (crop) context.crop(crop);
      const { width, height } = crop ?? asset;
      if (Math.max(width, height) > max)
        context.resize(width >= height ? { width: max } : { height: max });
      const image = await context.renderAsync();
      try {
        const photo = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.88 });
        if (Platform.OS === 'web') {
          try {
            body.append('file', await (await fetch(photo.uri)).blob(), 'image.jpg');
          } finally {
            URL.revokeObjectURL(photo.uri);
          }
        } else
          body.append('file', {
            uri: photo.uri,
            name: 'image.jpg',
            type: 'image/jpeg',
          } as unknown as Blob);
      } finally {
        image.release();
      }
    } finally {
      context.release();
    }
  }
  const { data } = await request<{ data: { id: string } }>('/media', { method: 'POST', body });
  return data.id;
}
export async function discardUpload(id: string) {
  try {
    await request('/media/' + id, { method: 'DELETE' });
  } catch {
    /* Attached media is protected by the server. */
  }
}

export async function uploadVideo(
  asset: ImagePickerAsset,
  purpose: 'story_video' | 'reel' = 'reel',
) {
  if ((asset.fileSize ?? asset.file?.size ?? 0) > 150 * 1024 * 1024)
    throw new Error('Choose a video under 150 MB.');
  const body = new FormData();
  body.append('purpose', purpose);
  if (Platform.OS === 'web') {
    if (!asset.file) throw new Error('Choose the video again.');
    body.append('file', asset.file, asset.file.name);
  } else {
    const mov =
      asset.mimeType === 'video/quicktime' || asset.fileName?.toLowerCase().endsWith('.mov');
    body.append('file', {
      uri: asset.uri,
      type: mov ? 'video/quicktime' : 'video/mp4',
      name: mov ? 'clip.mov' : 'clip.mp4',
    } as unknown as Blob);
  }
  const { data } = await request<{ data: { id: string } }>('/media/videos', {
    method: 'POST',
    body,
  });
  return data.id;
}

export async function waitForVideo(id: string, signal: AbortSignal) {
  for (let attempt = 0; attempt < 36; attempt++) {
    if (signal.aborted) throw new Error('Upload canceled.');
    const { data } = await request<{ data: { status: string; reason?: string } }>('/media/' + id, {
      signal,
    });
    if (data.status === 'ready') return;
    if (data.status !== 'pending')
      throw new Error(data.reason || 'Video processing failed. Select another video.');
    await new Promise((resolve) => setTimeout(resolve, Math.min(5000, 1000 + attempt * 500)));
  }
  throw new Error('Video is still processing. Tap Share to check again.');
}
