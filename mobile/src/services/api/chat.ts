import { useStore } from 'zustand';
import { chatDraft } from './chatDrafts';
import { readScreen, saveScreen, screenRevision } from './screenCache';
import { useOnlinePeers } from './presence';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { ApiError, request } from './client';
import { usePages, type Person } from './posts.api';
import { useLive } from './live';
import { uploadImage } from './media.api';
import type { ImagePickerAsset } from 'expo-image-picker';

export type Message = {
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
type Conversation = { peer: Person; thread: string };
export function useChat(id: string, postId?: string, reelId?: string) {
  const key = 'chat:' + id;
  const [conversation, setConversation] = useState(() => readScreen<Conversation>(key, true));
  const peer = conversation?.peer.id === id ? conversation.peer : undefined;
  const thread = peer ? conversation!.thread : '';
  const store = useMemo(
    () => chatDraft(JSON.stringify([id, postId, reelId])),
    [id, postId, reelId],
  );
  const { busy, photo, text: draft, next: nextDraft, delivered } = useStore(store);
  const [attempt, retry] = useState(0);
  const [error, setError] = useState('');
  const [bodyError, setBodyError] = useState('');
  const [typing, setTyping] = useState(false);
  const [focused, focus] = useState(false);
  const lastTyping = useRef(0);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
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
      const started = screenRevision();
      const cached = readScreen<Conversation>(key);
      if (cached) setConversation(cached);
      else
        (async () => {
          const person = await request<{ data: Person }>('/users/' + id, { signal });
          const result = await request<{ data: { id: string } }>('/conversations', {
            method: 'POST',
            body: { peer_id: id },
            signal,
          });
          if (!signal.aborted) {
            const value = { peer: person.data, thread: result.data.id };
            saveScreen(key, value, started);
            setConversation(value);
          }
        })().catch(() => {
          if (!signal.aborted) {
            setConversation(undefined);
            setError(
              'This conversation is unavailable. Check your connection or messaging permissions.',
            );
          }
        });
      return () => {
        controller.abort();
        focus(false);
        clearTimeout(timer.current);
        clearTimeout(typingTimer.current);
        typingTimer.current = undefined;
        lastTyping.current = 0;
        setTyping(false);
      };
    }, [id, attempt, key]),
  );
  const setMessages = history.setRows;
  const insert = useCallback(
    (row: Message) =>
      setMessages((old) =>
        old.some((m) => m.id === row.id)
          ? old
          : [row, ...old].sort(
              (a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id),
            ),
      ),
    [setMessages],
  );
  // A send may complete while this route is off the stack. Apply its result
  // once a matching view has history, even without an active socket.
  useEffect(() => {
    if (!delivered || !focused || history.loading || !thread) return;
    insert(delivered);
    store.setState({ delivered: undefined });
  }, [delivered, focused, history.loading, thread, insert, store]);
  const online = useOnlinePeers(thread ? [id] : []);
  useLive(thread ? 'conversations.' + thread : null, (event, data) => {
    if (event === 'connected') void history.reconcile();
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
    request(base + '/read', { method: 'PUT', body: { message_id: incoming } })
      .then(() => {
        const readAt = new Date().toISOString();
        setMessages((rows) => {
          const end = rows.findIndex((m) => m.id === incoming);
          if (end < 0) return rows;
          return rows.map((m, i) =>
            i >= end && !m.mine && !m.read_at ? { ...m, read_at: readAt } : m,
          );
        });
      })
      .catch(() => setError('Could not mark messages as read.'));
  }, [base, thread, incoming, focused, attempt, setMessages]);
  function change(value: string) {
    setBodyError('');
    store.setState((state) => (state.busy ? { next: value } : { text: value }));
    if (!value) {
      clearTimeout(typingTimer.current);
      typingTimer.current = undefined;
      if (!lastTyping.current) return;
      lastTyping.current = 0;
      void request(base + '/typing', { method: 'POST', body: { typing: false } }).catch(() => {});
      return;
    }
    // Short messages often finish before this timer. Don't put typing ahead of Send.
    if (typingTimer.current || Date.now() - lastTyping.current < 2500) return;
    typingTimer.current = setTimeout(() => {
      typingTimer.current = undefined;
      lastTyping.current = Date.now();
      void request(base + '/typing', { method: 'POST', body: { typing: true } }).catch(() => {});
    }, 350);
  }
  async function send(asset?: ImagePickerAsset) {
    const state = store.getState();
    const body = state.text.trim();
    if (state.busy || !thread || (!body && !asset)) return;
    store.setState({ busy: true, photo: asset });
    clearTimeout(typingTimer.current);
    typingTimer.current = undefined;
    lastTyping.current = 0;
    setError('');
    try {
      const key = JSON.stringify([thread, body, asset?.uri, postId, reelId]);
      const item =
        state.pending.key === key ? state.pending : { key, id: randomUUID(), attachment: '' };
      store.setState({ pending: item });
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
      store.setState((current) => ({
        delivered: result.data,
        text: current.next,
        next: '',
        photo: undefined,
        pending: { key: '', id: '', attachment: '' },
      }));
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.fields.body?.[0]) setBodyError(e.fields.body[0]);
      else setError(e instanceof Error ? e.message : 'Send failed. Please retry.');
    } finally {
      store.setState({ busy: false });
    }
  }
  return {
    peer,
    bodyError,
    error,
    setError,
    typing,
    busy,
    sending: busy ? draft.trim() : '',
    draft: busy ? nextDraft : draft,
    change,
    send,
    photo,
    setPhoto: (photo?: ImagePickerAsset) => store.setState({ photo }),
    history,
    online: online.has(id),
    retry: () => retry((v) => v + 1),
  };
}
