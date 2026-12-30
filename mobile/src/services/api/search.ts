import { readScreen, saveScreen, screenRevision } from './screenCache';
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import { request } from './client';
import { tokenStore } from './token';
import type { Person, PostRow } from './posts.api';
import type { Reel } from './reels.api';
type Group<T> = { items: T[]; next_cursor: string | null };
type Results = {
  users: Group<Person & { relationship?: PostRow['relationship'] }>;
  posts: Group<PostRow>;
  reels: Group<Reel>;
  hashtags: Group<{ id: number; name: string }>;
};
export function useSearch(query: string, topic: string) {
  const path =
    '/search?q=' + encodeURIComponent(query.trim()) + '&topic=' + encodeURIComponent(topic);
  const loaded = useRef('');
  const [result, set] = useState<Results | undefined>(() => readScreen<Results>(path));
  const [error, fail] = useState('');
  const [loading, load] = useState(!result);
  const active = useRef<AbortController | null>(null);
  const pending = useRef(new Set<string>());
  const fetchPage = useCallback(
    async (group?: keyof Results, cursor?: string | null) => {
      active.current?.abort();
      const controller = new AbortController();
      active.current = controller;
      const started = screenRevision();
      load(true);
      fail('');
      try {
        const suffix =
          group && cursor
            ? '&' +
              (group === 'hashtags' ? 'tags' : group) +
              '_cursor=' +
              encodeURIComponent(cursor)
            : '';
        const { data } = await request<{ data: Results }>(path + suffix, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        loaded.current = path;
        if (!group) saveScreen(path, data, started);
        set((old) => {
          if (!old || !group) return data;
          const prev = old[group].items;
          return {
            ...old,
            [group]: {
              ...data[group],
              items: [
                ...prev,
                ...data[group].items.filter((row) => !prev.some((x) => x.id === row.id)),
              ],
            },
          };
        });
      } catch {
        if (!controller.signal.aborted) fail('Search failed. Tap to retry.');
      } finally {
        if (!controller.signal.aborted) load(false);
      }
    },
    [path],
  );
  useFocusEffect(
    useCallback(() => {
      const cleanup = () => active.current?.abort();
      const cached = readScreen<Results>(path);
      if (cached) {
        if (loaded.current !== path) set(cached);
        loaded.current = path;
        load(false);
        fail('');
        return cleanup;
      }
      if (loaded.current !== path) {
        set(undefined);
        loaded.current = '';
      }
      load(true);
      fail('');
      const timer = setTimeout(() => void fetchPage(), 250);
      return () => {
        clearTimeout(timer);
        cleanup();
      };
    }, [fetchPage, path]),
  );
  async function follow(id: string) {
    if (pending.current.has(id)) return;
    pending.current.add(id);
    try {
      if (!(await tokenStore.read())) return router.push('/(auth)/sign-in');
      fail('');
      const state = result?.users.items.find((p) => p.id === id)?.relationship;
      const { data } = await request<{ data: { state: PostRow['relationship'] } }>(
        '/users/' + id + '/follow',
        { method: state && state !== 'none' ? 'DELETE' : 'PUT' },
      );
      set(
        (old) =>
          old && {
            ...old,
            users: {
              ...old.users,
              items: old.users.items.map((u) =>
                u.id === id ? { ...u, relationship: data.state } : u,
              ),
            },
          },
      );
    } catch {
      fail('Follow change failed. Tap to reload.');
    } finally {
      pending.current.delete(id);
    }
  }
  return {
    result,
    loading,
    error,
    follow,
    more: (group?: keyof Results) => fetchPage(group, group ? result?.[group].next_cursor : null),
  };
}
