import { readScreen, saveScreen, screenRevision } from './screenCache';
import { registerForPush, PushUnavailable } from './devices';
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSocialStore, type SocialPreferences } from '../../store/useSocialStore';
import { ApiError, request } from './client';
import { tokenStore } from './token';

type Preferences = Omit<SocialPreferences, 'appearance'>;
export type PreferenceKey = keyof Preferences;
type Result = { data: Preferences };
const path = '/me/preferences';

function commit(values: Preferences) {
  useSocialStore.setState((state) => ({
    preferences: { ...values, appearance: state.preferences.appearance },
  }));
}

export function usePreferences() {
  const [values, setValues] = useState<Preferences | undefined>(() =>
    readScreen<Preferences>(path),
  );
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const version = useRef(0);
  const saving = useRef(false);
  useFocusEffect(
    useCallback(() => {
      const current = ++version.current;
      const controller = new AbortController();
      setError('');
      const cached = readScreen<Preferences>(path);
      if (cached && !attempt) {
        setValues(cached);
        setBusy(false);
        setStatus('Changes are saved to your account.');
        return () => {
          version.current++;
        };
      }
      const started = screenRevision();
      setBusy(true);
      setStatus(attempt ? 'Retrying' : '');
      async function load() {
        if (!(await tokenStore.read())) {
          if (version.current === current) setValues(undefined);
          if (version.current === current) setStatus('Sign in to change your account preferences.');
          return;
        }
        const { data } = await request<Result>(path, { signal: controller.signal });
        if (version.current !== current) return;
        saveScreen(path, data, started);
        commit(data);
        setValues(data);
        setStatus('Changes are saved to your account.');
      }
      void load()
        .catch((e) => {
          if (version.current !== current) return;
          const message =
            e instanceof ApiError && e.status === 401
              ? 'Sign in to change your account preferences.'
              : 'Unable to load preferences.';
          setError(message);
          setStatus(message);
        })
        .finally(() => {
          if (version.current === current) setBusy(false);
        });
      return () => {
        version.current++;
        controller.abort();
      };
    }, [attempt]),
  );

  async function save(key: PreferenceKey, value: boolean) {
    if (!values || busy || saving.current) return;
    const current = version.current;
    saving.current = true;
    setBusy(true);
    setError('');
    setStatus('Saving...');
    setValues({ ...values, [key]: value });
    try {
      if (key === 'pushNotifications' && value) await registerForPush(true);
      if (version.current !== current) return;
      const { data } = await request<Result>(path, { method: 'PATCH', body: { [key]: value } });
      if (version.current !== current) return;
      saveScreen(path, data, screenRevision());
      commit(data);
      setValues(data);
      setStatus('Saved to your account.');
    } catch (error) {
      if (version.current !== current) return;
      setValues(values);
      setError('Save failed');
      if (error instanceof PushUnavailable) {
        setError('');
        setStatus(error.message);
        return;
      }
      setStatus('Unable to confirm your change. Refresh and try again.');
    } finally {
      saving.current = false;
      if (version.current === current) setBusy(false);
    }
  }
  return {
    values,
    loading: busy && !values,
    status,
    error,
    enabled: !!values && !busy && !error,
    save,
    retry: () => setAttempt((x) => x + 1),
  };
}
