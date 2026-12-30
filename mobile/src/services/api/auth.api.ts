import { ApiError, request } from './client';
import { tokenStore } from './token';
export type Account = {
  id: string;
  name: string;
  username: string;
  email: string;
  bio: string | null;
  avatar: string | null;
  location: string | null;
  verified: boolean;
};

export async function restoreAccount(signal: AbortSignal): Promise<Account | null> {
  if (!(await tokenStore.read())) return null;
  try {
    const { data } = await request<{ data: Account }>('/me', { signal });
    if (!data?.id || !data.username || !data.name)
      throw new ApiError(0, 'Unable to load your profile.');
    return data;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
}

type Session = { user: Account; token: string; expires_at: string };
export type Challenge = { challenge: string };
export async function login(email: string, password: string) {
  const { data } = await request<{ data: Session | Challenge }>('/auth/login', {
    method: 'POST',
    public: true,
    body: { email, password },
    timeoutMs: 45000,
  });
  if (!('token' in data)) {
    if (data.challenge) return data;
    throw new ApiError(0, 'Invalid sign-in response.');
  }
  if (!data.user?.id || !data.token) throw new ApiError(0, 'Unable to start your session.');
  await tokenStore.write(data.token);
  return data.user;
}

export async function logout() {
  if (await tokenStore.read()) {
    try {
      await request<void>('/auth/logout', { method: 'POST' });
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
    await tokenStore.clear();
  }
}

async function authPost<T>(path: string, body: unknown) {
  const response = await request<{ data: T }>('/auth/' + path, {
    method: 'POST',
    body,
    timeoutMs: ['register', 'forgot-password', 'resend'].includes(path) ? 45000 : undefined,
    public: true,
  });
  return response.data;
}
export const verifyCode = (challenge: string, code: string) =>
  authPost<Session | { grant: string }>('verify', { challenge, code });
export const resendCode = (challenge: string) => authPost<Challenge>('resend', { challenge });
export const resetPassword = (grant: string, password: string, confirmation: string) =>
  request<void>('/auth/reset-password', {
    method: 'POST',
    public: true,
    body: { grant, password, password_confirmation: confirmation },
  });
export const forgotPassword = (contact: string) =>
  authPost<Challenge>('forgot-password', { contact });
export const register = (input: {
  name: string;
  username: string;
  email: string;
  password: string;
  accepted: boolean;
}) => authPost<Challenge>('register', input);
export async function available(username: string, signal: AbortSignal) {
  const { data } = await request<{ data: { available: boolean } }>(
    '/users/availability?username=' + encodeURIComponent(username),
    { public: true, signal },
  );
  return data.available;
}
