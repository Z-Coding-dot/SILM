import type { Crop } from '../../components/PhotoCrop';
import type { ImagePickerAsset } from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { randomUUID } from 'expo-crypto';
import {
  readAsStringAsync,
  createUploadTask,
  FileSystemUploadType,
  getInfoAsync,
} from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { ApiError, request } from './client';

type Purpose = 'avatar' | 'post' | 'story' | 'cover' | 'chat';
type Transfer = { signal?: AbortSignal; onProgress?: (percent: number) => void };
function checkSize(bytes: number, purpose: Purpose | 'story_video' | 'reel') {
  const limit = purpose === 'reel' ? 512 : purpose === 'story_video' ? 150 : 5;
  if (bytes > limit * 1024 * 1024)
    throw new ApiError(
      413,
      'Choose a ' + (limit === 5 ? 'photo' : 'video') + ' up to ' + limit + ' MB.',
    );
}
async function sendFile(
  uri: string,
  purpose: Purpose | 'story_video' | 'reel',
  mimeType: string,
  transfer?: Transfer,
) {
  // Use the picker URI directly. Some Expo Go runtimes lack the File constructor.
  const file = await getInfoAsync(uri).catch(() => null);
  if (!file?.exists || file.isDirectory || !file.size)
    throw new ApiError(0, 'Cannot read this file. Select a file saved on your phone.');
  const video = purpose === 'story_video' || purpose === 'reel';
  checkSize(file.size, purpose);
  const { data } = await request<{ data: { id: string } }>(video ? '/media/videos' : '/media', {
    method: 'POST',
    ...transfer,
    upload: async (url, headers, signal, onBytes) => {
      const task = createUploadTask(
        url,
        uri,
        {
          httpMethod: 'POST',
          uploadType: FileSystemUploadType.MULTIPART,
          fieldName: 'file',
          parameters: { purpose },
          mimeType,
          headers,
        },
        ({ totalBytesSent, totalBytesExpectedToSend }) =>
          onBytes(totalBytesSent, totalBytesExpectedToSend),
      );
      const cancel = () => {
        void task.cancelAsync().catch(() => {});
      };
      if (signal.aborted) throw new ApiError(0, 'Upload canceled.');
      signal.addEventListener('abort', cancel);
      try {
        const result = await task.uploadAsync();
        if (!result) throw new Error('Upload canceled.');
        return result;
      } finally {
        signal.removeEventListener('abort', cancel);
      }
    },
  });
  return data.id;
}
export async function uploadImage(asset: ImagePickerAsset, purpose: Purpose, crop?: Crop) {
  const mime = asset.mimeType ?? '';
  if (
    purpose === 'chat' &&
    Platform.OS !== 'web' &&
    ['image/jpeg', 'image/png', 'image/webp'].includes(mime) &&
    /\.(jpe?g|png|webp)$/i.test(asset.uri) &&
    (asset.fileSize ?? 0) <= 5242880 &&
    Math.max(asset.width, asset.height) <= 4096
  )
    return sendFile(asset.uri, purpose, mime);
  let body: FormData;
  if (
    !crop &&
    Platform.OS === 'web' &&
    asset.file &&
    ['image/jpeg', 'image/webp', 'image/png'].includes(asset.file.type) &&
    asset.file.size <= 5242880 &&
    Math.max(asset.width, asset.height) <= 4096
  ) {
    body = new FormData();
    body.append('purpose', purpose);
    body.append('file', asset.file, asset.file.name);
  } else {
    const context = ImageManipulator.manipulate(asset.uri);
    const max = purpose === 'avatar' ? 1024 : purpose === 'chat' ? 4096 : 2048;
    try {
      if (crop) context.crop(crop);
      const { width, height } = crop ?? asset;
      if (Math.max(width, height) > max)
        context.resize(width >= height ? { width: max } : { height: max });
      const image = await context.renderAsync();
      try {
        const photo = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.88 });
        if (Platform.OS === 'web') {
          body = new FormData();
          body.append('purpose', purpose);
          try {
            body.append('file', await (await fetch(photo.uri)).blob(), 'image.jpg');
          } finally {
            URL.revokeObjectURL(photo.uri);
          }
        } else return sendFile(photo.uri, purpose, 'image/jpeg');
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

async function readPart(asset: ImagePickerAsset, position: number, length: number) {
  if (Platform.OS !== 'web')
    return readAsStringAsync(asset.uri, { encoding: 'base64', position, length });
  if (!asset.file) throw new Error('Choose the video again.');
  const slice = asset.file.slice(position, position + length);
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('Cannot read the selected video.'));
    reader.readAsDataURL(slice);
  });
}

async function sendReelParts(asset: ImagePickerAsset, transfer?: Transfer) {
  const info = Platform.OS === 'web' ? null : await getInfoAsync(asset.uri);
  const size = info?.exists ? info.size : asset.file?.size;
  if (!size) throw new Error('Choose the video again.');
  checkSize(size, 'reel');
  const upload = randomUUID();
  transfer?.onProgress?.(0);
  // 720 KiB remains below 1 MiB including base64 and JSON overhead.
  for (let offset = 0; offset < size; offset += 737280) {
    if (transfer?.signal?.aborted) throw new Error('Upload canceled.');
    const length = Math.min(737280, size - offset);
    const chunk = await readPart(asset, offset, length);
    const { data } = await request<{ data: { offset?: number; id?: string } }>(
      '/media/reel-parts',
      {
        method: 'POST',
        body: { upload, offset, size, chunk },
        signal: transfer?.signal,
        timeoutMs: 300000,
      },
    );
    const next = offset + length;
    transfer?.onProgress?.(Math.floor((next * 100) / size));
    if (data.id && next === size) return data.id;
    if (data.offset !== next) break;
  }
  throw new Error('Upload interrupted. Tap Share to retry.');
}

export async function uploadVideo(
  asset: ImagePickerAsset,
  purpose: 'story_video' | 'reel' = 'reel',
  transfer?: Transfer,
) {
  checkSize(asset.fileSize ?? asset.file?.size ?? 0, purpose);
  try {
    return await uploadWholeVideo(asset, purpose, transfer);
  } catch (error) {
    if (purpose !== 'reel' || !(error instanceof ApiError) || error.status !== 413) throw error;
    return sendReelParts(asset, transfer);
  }
}

async function uploadWholeVideo(
  asset: ImagePickerAsset,
  purpose: 'story_video' | 'reel' = 'reel',
  transfer?: Transfer,
) {
  if (Platform.OS !== 'web') {
    const mov =
      asset.mimeType === 'video/quicktime' || asset.fileName?.toLowerCase().endsWith('.mov');
    return sendFile(asset.uri, purpose, mov ? 'video/quicktime' : 'video/mp4', transfer);
  }
  if (!asset.file) throw new Error('Choose the video again.');
  const body = new FormData();
  body.append('purpose', purpose);
  body.append('file', asset.file, asset.file.name);
  const { data } = await request<{ data: { id: string } }>('/media/videos', {
    method: 'POST',
    ...transfer,
    upload: (url, headers, signal, onBytes) =>
      new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const cancel = () => xhr.abort();
        if (signal.aborted) return reject(new Error('Upload canceled.'));
        xhr.upload.onprogress = (event) => onBytes(event.loaded, event.total);
        xhr.onload = () => resolve({ status: xhr.status, body: xhr.responseText });
        xhr.onabort = xhr.onerror = () => reject(new Error('Transfer interrupted.'));
        xhr.onloadend = () => signal.removeEventListener('abort', cancel);
        xhr.open('POST', url);
        for (const [key, value] of Object.entries(headers)) xhr.setRequestHeader(key, value);
        signal.addEventListener('abort', cancel);
        xhr.send(body);
      }),
  });
  return data.id;
}

export class VideoProcessingError extends Error {}

export async function waitForVideo(id: string, signal: AbortSignal) {
  const deadline = Date.now() + 12 * 60_000;
  for (let attempt = 0; Date.now() < deadline; attempt++) {
    if (signal.aborted) throw new Error('Upload canceled.');
    const result = await request<{ data: { status: string; reason?: string } }>('/media/' + id, {
      signal,
    }).catch((error) => {
      if (signal.aborted || !(error instanceof ApiError)) throw error;
      if (error.status === 429) {
        return { data: { status: 'pending', reason: undefined }, retryAfter: 60000 };
      }
      if (error.status === 0 || error.status >= 500)
        return { data: { status: 'pending', reason: undefined } };
      throw error;
    });
    const { data } = result;
    if (data.status === 'ready') return;
    if (data.status !== 'pending')
      throw new VideoProcessingError(
        data.reason || 'Video processing failed. Select another video.',
      );
    const delay =
      'retryAfter' in result && result.retryAfter
        ? result.retryAfter
        : Math.min(5000, 1000 + attempt * 500);
    await new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', done);
        resolve();
      };
      const timer = setTimeout(done, delay);
      signal.addEventListener('abort', done);
      if (signal.aborted) done();
    });
  }
  throw new Error('Video is still processing. Tap Share to check again.');
}
