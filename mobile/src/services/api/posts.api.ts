import { relativeTime } from '../../localization/time';
import { useSocialStore } from '../../store/useSocialStore';
import { readScreen, saveScreen, screenRevision, updateScreen, forgetScreen } from './screenCache';
import { usePublication } from '../../store/publication';
import { useFocusEffect } from 'expo-router';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { request, type Page, ApiError } from './client';
import type { FeedPost, CommunityUser } from '../../types/social';

export type Person = Omit<CommunityUser, 'location' | 'avatar'> & { avatar: string | null };
export type PostRow = Omit<FeedPost, 'author' | 'time' | 'image' | 'place' | 'caption'> & {
  views: number;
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
  time: relativeTime(p.created_at),
});
export function usePages<T extends { id: string }>(path: string, enabled = true, single = false) {
  type Snapshot = { rows: T[]; cursor: string | null; unread: number; depth: number };
  const signed = useSocialStore((s) => s.isAuthenticated);
  const key = (signed ? 'account:' : 'guest:') + (single ? 'item:' : 'list:') + path;
  const [initial] = useState(() => (enabled ? readScreen<Snapshot>(key, true) : undefined));
  const lastSnapshot = useRef(initial);
  const loaded = useRef(initial ? key : '');
  const [rows, setRows] = useState<T[]>(initial?.rows ?? []);
  const [cursor, setCursor] = useState<string | null>(initial?.cursor ?? null);
  const [unread, setUnread] = useState(initial?.unread ?? 0);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState('');
  const current = useRef<AbortController | null>(null);
  // A socket subscription can finish during pagination. Reconcile after the active
  // request, keeping the current list visible and preserving its page depth.
  const depth = useRef(initial?.depth ?? 1);
  const deferred = useRef(false);
  useLayoutEffect(() => {
    const previous = lastSnapshot.current;
    if (!previous || loaded.current !== key || loading || error) return;
    if (previous.rows === rows && previous.cursor === cursor && previous.unread === unread) return;
    const snapshot = { rows, cursor, unread, depth: depth.current };
    if (updateScreen(key, previous, snapshot)) lastSnapshot.current = snapshot;
  }, [key, rows, cursor, unread, loading, error]);
  const load = useCallback(
    async function fetchPages(next: string | null, background = false): Promise<void> {
      if (background && current.current) {
        deferred.current = true;
        return;
      }
      current.current?.abort();
      const controller = new AbortController();
      current.current = controller;
      const started = screenRevision();
      if (!background) {
        setLoading(true);
        setError('');
        if (!next) {
          loaded.current = '';
          setUnread(0);
          setRows([]);
          setCursor(null);
          depth.current = 1;
        }
      }
      try {
        const items: T[] = [];
        let pages = 0;
        let remaining = background ? depth.current : 1;
        let offset = next;
        let total: number | undefined;
        do {
          const page: Page<T> = single
            ? { data: [(await request<{ data: T }>(path, { signal: controller.signal })).data] }
            : await request<Page<T>>(
                path +
                  (offset
                    ? (path.includes('?') ? '&' : '?') + 'cursor=' + encodeURIComponent(offset)
                    : ''),
                { signal: controller.signal },
              );
          if (controller.signal.aborted) return;
          items.push(...page.data);
          offset = page.meta?.next_cursor ?? page.next_cursor ?? null;
          total ??= page.unread;
          pages++;
        } while (offset && --remaining > 0);
        depth.current = next ? depth.current + pages : pages;
        loaded.current = key;
        if (!next) {
          const snapshot = { rows: items, cursor: offset, unread: total ?? 0, depth: pages };
          lastSnapshot.current = snapshot;
          saveScreen<Snapshot>(key, snapshot, started);
        }
        setRows((old) =>
          Array.from(
            new Map((next ? [...old, ...items] : items).map((row) => [row.id, row])).values(),
          ),
        );
        setCursor(offset);
        if (total != null) setUnread(total);
        setError('');
      } catch (e) {
        if (
          !controller.signal.aborted &&
          e instanceof ApiError &&
          [401, 403, 404].includes(e.status)
        ) {
          if (started === screenRevision()) forgetScreen(key);
          loaded.current = '';
          setRows([]);
          setCursor(null);
          setUnread(0);
        }
        if (!controller.signal.aborted)
          setError(
            e instanceof ApiError && e.status === 401
              ? 'Sign in to continue.'
              : 'Could not load items. Try again.',
          );
      } finally {
        if (!controller.signal.aborted) {
          current.current = null;
          setLoading(false);
          if (deferred.current) {
            deferred.current = false;
            void fetchPages(null, true);
          }
        }
      }
    },
    [path, single, key],
  );
  useFocusEffect(
    useCallback(() => {
      if (enabled) {
        const cached = readScreen<Snapshot>(key);
        if (cached) {
          if (
            loaded.current === key &&
            cached !== lastSnapshot.current &&
            depth.current > cached.depth
          ) {
            void load(null, true);
          } else if (loaded.current !== key || cached !== lastSnapshot.current) {
            lastSnapshot.current = cached;
            loaded.current = key;
            depth.current = cached.depth;
            setRows(cached.rows);
            setCursor(cached.cursor);
            setUnread(cached.unread);
          }
          setLoading(false);
          setError('');
          if (path.startsWith('/conversations')) void load(null, true);
        } else void load(null, loaded.current === key);
      }
      const unsubscribe = usePublication.subscribe((next, prev) => {
        if (
          enabled &&
          next.version !== prev.version &&
          (path.startsWith('/feed?') ||
            ['/reels', '/me/posts', '/me/reels', '/notifications'].includes(path))
        )
          void load(null, true);
      });
      return () => {
        unsubscribe();
        current.current?.abort();
        current.current = null;
        deferred.current = false;
      };
    }, [load, enabled, path, key]),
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
    refresh: () => load(null, loaded.current === key),
    reconcile: () => load(null, true),
  };
}

export function usePeople(query: string) {
  const path = '/search?q=' + encodeURIComponent(query.trim().slice(0, 100));
  const key = 'people:' + path;
  const [people, setPeople] = useState<CommunityUser[]>(
    () => readScreen<CommunityUser[]>(key) ?? [],
  );
  const [failed, setFailed] = useState(false);
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      const cached = readScreen<CommunityUser[]>(key);
      if (cached) {
        setPeople(cached);
        setFailed(false);
        return;
      }
      const started = screenRevision();
      const timer = setTimeout(() => {
        request<{ data: { users: { items: Person[] } } }>(path, { signal: controller.signal })
          .then(({ data }) => {
            if (!controller.signal.aborted) {
              setFailed(false);
              const results = data.users.items.map((person) => ({
                ...person,
                avatar: person.avatar ?? '',
                location: '',
              }));
              saveScreen(key, results, started);
              setPeople(results);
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
    }, [key, path]),
  );
  return { people, failed };
}
