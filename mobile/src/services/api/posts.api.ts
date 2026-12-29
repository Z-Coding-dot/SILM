import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { request, type Page, ApiError } from './client';
import type { FeedPost, CommunityUser } from '../../types/social';

export type Person = Omit<CommunityUser, 'location' | 'avatar'> & { avatar: string | null };
export type PostRow = Omit<FeedPost, 'author' | 'time' | 'image' | 'place' | 'caption'> & {
  author: Person;
  image: string | null;
  images: string[];
  place: string | null;
  caption: string | null;
  created_at: string;
  saved: boolean;
  liked: boolean;
  reposted: boolean;
  owned: boolean;
  relationship: 'none' | 'pending' | 'following';
  interest: string | null;
  reported: boolean;
};
export type CommentRow = {
  owned: boolean;
  id: string;
  author: Person;
  body: string;
  liked: boolean;
  created_at: string;
};
export const toPost = (p: PostRow) => ({
  ...p,
  author: { ...p.author, location: '', avatar: p.author.avatar ?? '' },
  image: p.image ?? '',
  place: p.place ?? '',
  caption: p.caption ?? '',
  time: new Date(p.created_at).toLocaleDateString(),
});
export function usePages<T extends { id: string }>(path: string, enabled = true, single = false) {
  const [rows, setRows] = useState<T[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const current = useRef<AbortController | null>(null);
  const load = useCallback(
    async (next: string | null) => {
      current.current?.abort();
      const controller = new AbortController();
      current.current = controller;
      setLoading(true);
      setError('');
      if (!next) {
        setRows([]);
        setCursor(null);
      }
      try {
        const page: Page<T> = single
          ? {
              data: [(await request<{ data: T }>(path, { signal: controller.signal })).data],
              meta: { next_cursor: null },
            }
          : await request<Page<T>>(
              path +
                (next
                  ? (path.includes('?') ? '&' : '?') + 'cursor=' + encodeURIComponent(next)
                  : ''),
              { signal: controller.signal },
            );
        if (controller.signal.aborted) return;
        setRows((old) =>
          next
            ? [...old, ...page.data.filter((item) => !old.some((x) => x.id === item.id))]
            : page.data,
        );
        setCursor(page.meta?.next_cursor ?? page.next_cursor ?? null);
        if (page.unread != null) setUnread(page.unread);
      } catch (e) {
        if (!controller.signal.aborted)
          setError(
            e instanceof ApiError && e.status === 401
              ? 'Sign in to continue.'
              : 'Could not load items. Try again.',
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [path, single],
  );
  useFocusEffect(
    useCallback(() => {
      if (enabled) void load(null);
      return () => current.current?.abort();
    }, [load, enabled]),
  );
  return {
    rows,
    setRows,
    unread,
    setUnread,
    loading,
    error,
    cursor,
    more: () => load(cursor),
    refresh: () => load(null),
  };
}

export function usePeople(query: string) {
  const [people, setPeople] = useState<CommunityUser[]>([]);
  const [failed, setFailed] = useState(false);
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      const timer = setTimeout(() => {
        request<{ data: { users: { items: Person[] } } }>(
          '/search?q=' + encodeURIComponent(query.trim().slice(0, 100)),
          { signal: controller.signal },
        )
          .then(({ data }) => {
            if (!controller.signal.aborted) {
              setFailed(false);
              setPeople(
                data.users.items.map((person) => ({
                  ...person,
                  avatar: person.avatar ?? '',
                  location: '',
                })),
              );
            }
          })
          .catch(() => {
            if (!controller.signal.aborted) {
              setPeople([]);
              setFailed(true);
            }
          });
      }, 250);
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }, [query]),
  );
  return { people, failed };
}
