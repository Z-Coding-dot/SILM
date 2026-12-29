import { tokenStore } from './token';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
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
    throw new ApiError(0, 'The SILM server address is not configured.');
  const token = options.public ? null : await tokenStore.read();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (options.signal?.aborted) cancel();
  options.signal?.addEventListener('abort', cancel);
  const multipart = options.body instanceof FormData;
  const timeout = setTimeout(cancel, multipart ? 90000 : 15000);
  try {
    const response = await fetch(base + path, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(!multipart && options.body ? { 'Content-Type': 'application/json' } : {}),
      },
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
    if (response.status === 204) return undefined as T;
    const json = await response.json().catch(() => null);
    if (!response.ok) {
      const error = Object.values<string[]>(json?.errors ?? {})[0]?.[0];
      throw new ApiError(
        response.status,
        response.status >= 500
          ? 'SILM is temporarily unavailable.'
          : (error ?? json?.message ?? 'Unable to complete your request.'),
      );
    }
    if (!json) throw new ApiError(0, 'Unexpected server response.');
    return json as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, 'Unable to connect. Check your connection and try again.');
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', cancel);
  }
}
