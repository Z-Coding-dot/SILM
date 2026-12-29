import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { request } from './client';
import { usePages, type Person } from './posts.api';
import { useLive } from './live';
import { uploadImage } from './media.api';
import type { ImagePickerAsset } from 'expo-image-picker';

type Message = {
  id: string;
  mine: boolean;
  created_at: string;
  body: string | null;
  attachments: { url: string }[];
  read_at: string | null;
  post_id: string | null;
  reel_id: string | null;
  story_id: string | null;
};
export function useChat(id: string, postId?: string, reelId?: string) {
  const [peer, setPeer] = useState<Person>();
  const [thread, setThread] = useState('');
  const [attempt, retry] = useState(0);
  const [error, setError] = useState('');
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const [focused, focus] = useState(false);
  const [photo, setPhoto] = useState<ImagePickerAsset>();
  const lock = useRef(false);
  const lastTyping = useRef(0);
  const pending = useRef({ key: '', id: '', attachment: '' });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const base = '/conversations/' + thread;
  const history = usePages<Message>(base + '/messages', !!thread);
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      const signal = controller.signal;
      if (attempt) setTyping(false);
      focus(true);
      setError('');
      (async () => {
        const person = await request<{ data: Person }>('/users/' + id, { signal });
        const result = await request<{ data: { id: string } }>('/conversations', {
          method: 'POST',
          body: { peer_id: id },
          signal,
        });
        if (!signal.aborted) {
          setPeer(person.data);
          setThread(result.data.id);
        }
      })().catch(() => {
        if (!signal.aborted) {
          setPeer(undefined);
          setThread('');
          setError(
            'This conversation is unavailable. Check your connection or messaging permissions.',
          );
        }
      });
      return () => {
        controller.abort();
        focus(false);
        clearTimeout(timer.current);
        setTyping(false);
      };
    }, [id, attempt]),
  );
  const insert = (row: Message) =>
    history.setRows((old) =>
      [row, ...old.filter((m) => m.id !== row.id)].sort(
        (a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id),
      ),
    );
  const [present, setPresent] = useState(false);
  const presence = useLive(thread ? 'online.' + thread : null, (event, data) => {
    if (event === 'connected') setPresent(data.presence?.ids?.includes(id) ?? false);
    if (data.user_id === id && event === 'pusher_internal:member_added') setPresent(true);
    if (data.user_id === id && event === 'pusher_internal:member_removed') setPresent(false);
  });
  const state = useLive(thread ? 'conversations.' + thread : null, (event, data) => {
    if (event === 'connected') void history.refresh();
    if (event === 'typing' && data.sender === id) {
      clearTimeout(timer.current);
      setTyping(!!data.typing);
      timer.current = setTimeout(() => setTyping(false), 5000);
    }
    if (event === 'message.created' && data.sender === id) {
      setTyping(false);
      request<{ data: Message }>(base + '/messages/' + data.id)
        .then((r) => insert(r.data))
        .catch(() => history.refresh());
    }
    if (event === 'message.read' && data.reader === id)
      history.setRows((rows) => {
        const i = rows.findIndex((row) => row.id === data.id);
        return i < 0
          ? rows
          : rows.map((m, j) =>
              j >= i && m.mine ? { ...m, read_at: m.read_at || new Date().toISOString() } : m,
            );
      });
  });
  const incoming = history.rows.find((m) => !m.mine && !m.read_at)?.id;
  useEffect(() => {
    if (!incoming || !thread || !focused) return;
    request(base + '/read', { method: 'PUT', body: { message_id: incoming } }).catch(() =>
      setError('Could not mark messages as read.'),
    );
  }, [base, thread, incoming, focused, attempt]);
  function change(value: string) {
    setDraft(value);
    if (value && Date.now() - lastTyping.current < 2500) return;
    lastTyping.current = value ? Date.now() : 0;
    void request(base + '/typing', { method: 'POST', body: { typing: !!value } }).catch(() => {});
  }
  async function send(asset?: ImagePickerAsset) {
    const body = draft.trim();
    if (lock.current || !thread || (!body && !asset)) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setPhoto(asset);
    try {
      const key = JSON.stringify([thread, body, asset?.uri, postId, reelId]);
      if (pending.current.key !== key) pending.current = { key, id: randomUUID(), attachment: '' };
      const item = pending.current;
      if (asset && !item.attachment) item.attachment = await uploadImage(asset, 'chat');
      const result = await request<{ data: Message }>(base + '/messages', {
        method: 'POST',
        body: {
          client_id: item.id,
          body: body || undefined,
          attachment_id: item.attachment || undefined,
          post_id: postId,
          reel_id: reelId,
        },
      });
      insert(result.data);
      item.key = '';
      change('');
      setPhoto(undefined);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Send failed. Please retry.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return {
    peer,
    error,
    setError,
    typing,
    busy,
    draft,
    change,
    send,
    photo,
    setPhoto,
    history,
    state,
    online: presence === 'live' && present,
    retry: () => retry((v) => v + 1),
  };
}
