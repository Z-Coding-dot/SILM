import { useFieldErrors, profileErrors } from '../../components/auth/fields';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ApiError, request } from './client';
import type { Account } from './auth.api';
import { tokenStore } from './token';
import { activateAccount } from './session';

type Provider = 'google' | 'apple';
type Start = { url: string; proof: string; return_url: string };
type Signup = { name: string; username: string; accepted: boolean };
export function useIdentity(link = false) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const { validate, clear, errors, server } = useFieldErrors();
  const lock = useRef(false);
  async function open(provider: Provider, signup?: Signup) {
    if (lock.current) return;
    const label = provider === 'apple' ? 'Apple' : 'Google';
    setNotice('');
    if (
      !validate(
        signup
          ? {
              ...profileErrors(signup.name, signup.username),
              accepted: signup.accepted ? undefined : 'Please accept the terms.',
            }
          : {},
      )
    )
      return;
    lock.current = true;
    setBusy(true);
    setNotice('Opening ' + label + '…');
    try {
      const path = '/auth/' + provider;
      const web = Platform.OS === 'web';
      const { data } = await request<{ data: Start }>(path + '/start', {
        method: 'POST',
        public: true,
        body: { web },
      });
      const url = new URL(data.url);
      if (
        url.origin !==
          (provider === 'google' ? 'https://accounts.google.com' : 'https://appleid.apple.com') ||
        (web
          ? new URL(data.return_url).origin !== window.location.origin
          : data.return_url !== 'karaktar://identity')
      )
        throw new Error('Provider configuration unavailable.');
      const response = await WebBrowser.openAuthSessionAsync(data.url, data.return_url);
      if (response.type !== 'success') {
        setNotice('Sign-in canceled.');
        return;
      }
      const redirect = new URL(response.url);
      const ticket = redirect.searchParams.get('ticket');
      if (!ticket || response.url.split('?')[0] !== data.return_url) {
        setNotice('Sign-in canceled.');
        return;
      }
      const result = await request<{ data: { user: Account; token: string } }>(
        path + (link ? '/link' : ''),
        { method: 'POST', public: !link, body: { ...signup, proof: data.proof, ticket } },
      );
      if (link) {
        setNotice(label + ' account linked.');
        return;
      }
      if (!result.data?.token || !result.data.user?.id) throw new Error();
      await tokenStore.write(result.data.token);
      activateAccount(result.data.user);
      router.replace('/(tabs)');
    } catch (e) {
      if (signup && e instanceof ApiError && e.status === 422) {
        setNotice('');
        server(e, ['name', 'username', 'accepted']);
        return;
      }
      setNotice(
        e instanceof ApiError && e.status === 503
          ? label + ' sign-in is unavailable. Please continue with email.'
          : e instanceof ApiError && e.status === 422 && !signup && !link
            ? 'New to Karaktar? Select Create with a provider and enter your profile, then try again.'
            : e instanceof ApiError
              ? e.message
              : 'Could not complete sign-in. Please try again.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return {
    open,
    busy,
    notice: notice || errors.form,
    errors,
    clear,
    reset: () => {
      validate({});
      setNotice('');
    },
  };
}
