import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { create } from 'zustand';
import { useSocialStore } from '../../store/useSocialStore';
import { request } from './client';

const presence = create<{ watch: string; online: Set<string> }>(() => ({
  watch: '',
  online: new Set(),
}));

// Only request status for peers shown on the focused chat or inbox.
export function useOnlinePeers(ids: string[]) {
  const watch = ids.slice(0, 100).join(',');
  useFocusEffect(
    useCallback(() => {
      presence.setState({ watch });
      return () => {
        if (presence.getState().watch === watch) presence.setState({ watch: '' });
      };
    }, [watch]),
  );
  return presence((s) => s.online);
}

export function useAppPresence() {
  const signed = useSocialStore((s) => s.isAuthenticated);
  const visible = useSocialStore((s) => s.preferences.showActivity);
  useEffect(() => {
    if (!signed) {
      presence.setState({ online: new Set() });
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let current: AbortController | undefined;
    const refresh = () => {
      clearTimeout(timer);
      current?.abort();
      const controller = new AbortController();
      current = controller;
      const active = visible && AppState.currentState === 'active';
      const watch = presence.getState().watch;
      if (!active) presence.setState({ online: new Set() });
      void request<{ data: string[] }>('/me/presence', {
        method: 'PUT',
        signal: controller.signal,
        timeoutMs: 5000,
        body: { active, peers: active && watch ? watch.split(',') : [] },
      })
        .then(({ data }) => {
          if (!controller.signal.aborted) presence.setState({ online: new Set(data) });
        })
        .catch(() => {
          if (!controller.signal.aborted) presence.setState({ online: new Set() });
        });
      if (active) timer = setTimeout(refresh, watch ? 5000 : 15000);
    };
    const sub = AppState.addEventListener('change', refresh);
    const unsubscribe = presence.subscribe((next, prev) => {
      if (next.watch !== prev.watch) {
        clearTimeout(timer);
        timer = setTimeout(refresh, 120);
      }
    });
    refresh();
    return () => {
      clearTimeout(timer);
      current?.abort();
      sub.remove();
      unsubscribe();
    };
  }, [signed, visible]);
}
