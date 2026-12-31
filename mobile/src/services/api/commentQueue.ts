import { sessionVersion } from './token';
import { useState, useRef } from 'react';
import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useSocialStore } from '../../store/useSocialStore';
import { request } from './client';
import type { CommentRow } from './posts.api';

export function useCommentQueue() {
  const [pending, setPending] = useState<{ id: string; body: string }[]>([]);
  const failed = useRef(new Map<string, string>());
  const tail = useRef(Promise.resolve());
  function submit(
    path: string,
    body: string,
    parent: string | null | undefined,
    clear: () => void,
    accept: (row: CommentRow) => void,
    restore: () => void,
    error: (value: string) => void,
  ) {
    if (!body.trim()) return;
    if (!useSocialStore.getState().isAuthenticated) {
      router.push('/(auth)/sign-in');
      return;
    }
    const key = JSON.stringify([path, body, parent]);
    const id = failed.current.get(key) ?? randomUUID();
    failed.current.delete(key);
    clear();
    error('');
    setPending((old) => [...old, { id, body }]);
    const session = sessionVersion();
    tail.current = tail.current.then(async () => {
      try {
        if (session !== sessionVersion()) return;
        const { data } = await request<{ data: CommentRow }>(path + '/comments', {
          method: 'POST',
          body: { body, parent_id: parent, client_id: id },
        });
        accept(data);
      } catch (e) {
        failed.current.set(key, id);
        restore();
        error(e instanceof Error ? e.message : 'Could not send comment. Please retry.');
      } finally {
        setPending((old) => old.filter((item) => item.id !== id));
      }
    });
  }
  return { pending, submit };
}
