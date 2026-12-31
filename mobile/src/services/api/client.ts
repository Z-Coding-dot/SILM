import { invalidateChange } from './screenCache';
import { tokenStore } from './token';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string[]> = {},
  ) {
    super(message);
  }
}
export type Page<T> = {
  data: T[];
  meta?: { next_cursor: string | null };
  next_cursor?: string | null;
  unread?: number;
};
type Options = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT';
  body?: unknown;
  public?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
  onProgress?: (percent: number) => void;
  upload?: (
    url: string,
    headers: Record<string, string>,
    signal: AbortSignal,
    onBytes: (sent: number, total: number) => void,
  ) => Promise<{ status: number; body: string }>;
};
let invalidated: (() => void) | undefined;
export function onInvalidSession(fn: () => void) {
  invalidated = fn;
  return () => {
    if (invalidated === fn) invalidated = undefined;
  };
}

export async function request<T>(path: string, options: Options = {}): Promise<T> {
  const base = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
  if (!base || (!__DEV__ && !base.startsWith('https://')))
    throw new ApiError(0, 'The Karaktar server address is not configured.');
  const token = options.public ? null : await tokenStore.read();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (options.signal?.aborted) cancel();
  options.signal?.addEventListener('abort', cancel);
  const multipart = !!options.upload || options.body instanceof FormData;
  let timedOut = false;
  const expire = () => {
    timedOut = true;
    cancel();
  };
  const idleMs = options.timeoutMs ?? (multipart ? 300000 : 15000);
  let timeout = setTimeout(expire, idleMs);
  let lastSent = 0;
  let lastPercent = -1;
  const onBytes = (sent: number, total: number) => {
    if (controller.signal.aborted || sent <= lastSent) return;
    lastSent = sent;
    clearTimeout(timeout);
    timeout = setTimeout(expire, idleMs);
    if (total <= 0) return;
    const percent = Math.min(100, Math.floor((sent / total) * 100));
    if (percent !== lastPercent) options.onProgress?.(percent);
    lastPercent = percent;
  };
  try {
    const headers = {
      Accept: 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(!multipart && options.body ? { 'Content-Type': 'application/json' } : {}),
    };
    const response = options.upload
      ? await options.upload(base + path, headers, controller.signal, onBytes)
      : await fetch(base + path, {
          method: options.method ?? 'GET',
          headers,
          body: multipart
            ? (options.body as FormData)
            : options.body
              ? JSON.stringify(options.body)
              : undefined,
          signal: controller.signal,
        });
    if (response.status === 401 && token && token === (await tokenStore.read())) {
      await tokenStore.clear();
      invalidated?.();
    }
    // A successful edit can change several lists (feed, bookmarks, profile, etc.).
    if (
      response.status >= 200 &&
      response.status < 300 &&
      options.method &&
      options.method !== 'GET' &&
      !['/media/reel-parts', '/broadcasting/auth', '/conversations', '/me/presence'].includes(
        path,
      ) &&
      !path.endsWith('/typing') &&
      !/^\/reels\/[^/]+\/views$/.test(path)
    )
      invalidateChange(path);
    if (response.status === 204) return undefined as T;
    let json;
    try {
      json = 'json' in response ? await response.json() : JSON.parse(response.body);
    } catch {
      json = null;
    }
    if (response.status < 200 || response.status >= 300) {
      if (multipart && response.status === 413)
        throw new ApiError(413, 'The server rejected the upload size. Choose a smaller file.');
      if (multipart && response.status === 429)
        throw new ApiError(429, 'Too many uploads. Wait a minute before trying again.');
      if (multipart && response.status >= 500)
        throw new ApiError(
          response.status,
          'The server could not store the file. Retry the upload.',
        );

      const error = Object.values<string[]>(json?.errors ?? {})[0]?.[0];
      throw new ApiError(
        response.status,
        response.status >= 500
          ? 'Karaktar is temporarily unavailable.'
          : (error ?? json?.message ?? 'Unable to complete your request.'),
        response.status === 422 ? (json?.errors ?? {}) : {},
      );
    }
    if (!json) throw new ApiError(0, 'Unexpected server response.');
    return json as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (multipart && timedOut)
      throw new ApiError(0, 'Upload stalled. Reconnect and tap Share to retry.');
    if (multipart) {
      if (__DEV__)
        console.warn('Media transfer failed', path, e instanceof Error ? e.name : 'unknown');
      throw new ApiError(0, 'File transfer interrupted. Keep Karaktar open and retry the upload.');
    }
    if (options.method === 'POST' && ['/posts', '/reels', '/stories'].includes(path))
      throw new ApiError(
        0,
        timedOut
          ? 'Publishing timed out. Tap Share to retry.'
          : 'Could not confirm publication. Tap Share to retry.',
      );
    throw new ApiError(0, 'Unable to connect. Check your connection and try again.');
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', cancel);
  }
}
