import { sessionVersion } from './token';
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

export type Quote = { id: string; mine: boolean; body: string | null };
export type Message = {
  reply_to?: Quote | null;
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
  const {
    busy,
    queue,
    quote,
    nextQuote,
    photo,
    text: draft,
    next: nextDraft,
    delivered,
  } = useStore(store);
  const [attempt, retry] = useState(0);
  const [error, setError] = useState('');
  const [bodyError, setBodyError] = useState('');
  const [typing, setTyping] = useState(false);
  const [focused, focus] = useState(false);
  const lastTyping = useRef(0);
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
  function removeLocal(messageId: string) {
    setMessages((rows) =>
      rows
        .filter((row) => row.id !== messageId)
        .map((row) => (row.reply_to?.id === messageId ? { ...row, reply_to: null } : row)),
    );
    store.setState((state) => ({
      quote: state.quote?.id === messageId ? undefined : state.quote,
      nextQuote: state.nextQuote?.id === messageId ? undefined : state.nextQuote,
      queue: state.queue.map((item) => (item.quote?.id === messageId ? { body: item.body } : item)),
    }));
  }
  const online = useOnlinePeers(thread ? [id] : []);
  const live = useLive(thread ? 'conversations.' + thread : null, (event, data) => {
    if (event === 'connected') void history.reconcile();
    if (event === 'typing' && data.sender === id) {
      clearTimeout(timer.current);
      setTyping(!!data.typing);
      timer.current = setTimeout(() => setTyping(false), 5000);
    }
    if (event === 'message.deleted' && data.id) removeLocal(data.id);
    if (event === 'message.created' && data.sender === id) {
      setTyping(false);
      if (data.text && data.created_at && data.id) {
        insert({
          id: data.id,
          body: data.text,
          created_at: data.created_at,
          mine: false,
          attachments: [],
          post_id: null,
          reel_id: null,
          story_id: null,
          read_at: null,
        });
        return;
      }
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
  const sync = useRef(history.reconcile);
  useEffect(() => {
    sync.current = history.reconcile;
  });
  useEffect(() => {
    if (!focused || !thread || live === 'live') return;
    const fallback = setInterval(() => void sync.current(), 3500);
    return () => clearInterval(fallback);
  }, [focused, thread, live]);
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
      if (!lastTyping.current) return;
      lastTyping.current = 0;
      void request(base + '/typing', { method: 'POST', body: { typing: false } }).catch(() => {});
      return;
    }
    if (Date.now() - lastTyping.current < 2000) return;
    lastTyping.current = Date.now();
    void request(base + '/typing', { method: 'POST', body: { typing: true } }).catch(() => {});
  }
  async function send(asset?: ImagePickerAsset) {
    const session = sessionVersion();
    const state = store.getState();
    if (state.busy) {
      if (state.next.trim())
        store.setState({
          queue: [...state.queue, { body: state.next.trim(), quote: state.nextQuote }],
          next: '',
          nextQuote: undefined,
        });
      return;
    }
    const body = state.text.trim();
    if (!thread || (!body && !asset)) return;
    store.setState({ busy: true, photo: asset });
    lastTyping.current = 0;
    setError('');
    try {
      const key = JSON.stringify([thread, body, asset?.uri, postId, reelId, state.quote?.id]);
      const item =
        state.pending.key === key ? state.pending : { key, id: randomUUID(), attachment: '' };
      store.setState({ pending: item });
      if (asset && !item.attachment) item.attachment = await uploadImage(asset, 'chat');
      if (session !== sessionVersion()) return;
      const result = await request<{ data: Message }>(base + '/messages', {
        method: 'POST',
        body: {
          client_id: item.id,
          reply_to_id: state.quote?.id,
          body: body || undefined,
          attachment_id: item.attachment || undefined,
          post_id: postId,
          reel_id: reelId,
        },
      });
      if (session !== sessionVersion()) return;
      insert(result.data);
      const more = store.getState().queue.length > 0;
      store.setState((current) => ({
        delivered: result.data,
        text: current.queue[0]?.body ?? current.next,
        quote: current.queue.length ? current.queue[0].quote : current.nextQuote,
        nextQuote: current.queue.length ? current.nextQuote : undefined,
        queue: current.queue.slice(1),
        next: current.queue.length ? current.next : '',
        busy: false,
        photo: undefined,
        pending: { key: '', id: '', attachment: '' },
      }));
      if (more) void send();
      return !more;
    } catch (e) {
      store.setState({ busy: false });
      if (e instanceof ApiError && e.fields.body?.[0]) setBodyError(e.fields.body[0]);
      else setError(e instanceof Error ? e.message : 'Send failed. Please retry.');
    }
  }
  return {
    async remove(message: Message) {
      setMessages((rows) => rows.filter((row) => row.id !== message.id));
      try {
        await request(base + '/messages/' + message.id, { method: 'DELETE' });
        removeLocal(message.id);
      } catch {
        insert(message);
        setError('Could not delete message.');
      }
    },
    peer,
    bodyError,
    error,
    setError,
    typing,
    busy,
    queue,
    quote: busy ? nextQuote : quote,
    sendingQuote: busy ? quote : undefined,
    setQuote: (value?: Quote) =>
      store.setState((state) => (state.busy ? { nextQuote: value } : { quote: value })),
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
