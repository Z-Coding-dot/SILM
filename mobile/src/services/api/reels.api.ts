import { useRef, useState } from 'react';
import { Platform, Share } from 'react-native';
import { router } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { request } from './client';
import { tokenStore } from './token';
import { usePages, type CommentRow, type PostRow } from './posts.api';
import type { CommunityReel } from '../../types/reel';

export type Reel = CommunityReel &
  Pick<
    PostRow,
    'liked' | 'saved' | 'reposted' | 'relationship' | 'owned' | 'interest' | 'reported'
  >;
export function useReelActions(
  reel: Reel,
  sheetOpen: boolean,
  update: (patch: Partial<Reel>, creator?: boolean) => void,
  dismiss: () => void,
) {
  const path = '/reels/' + reel.id;
  const page = usePages<CommentRow>(path + '/comments', sheetOpen);
  const [error, setError] = useState('');
  const [posting, setPosting] = useState('');
  const [commentError, setCommentError] = useState('');
  const [draft, setDraft] = useState('');
  const [reply, setReply] = useState<CommentRow | null>(null);
  const commentLock = useRef(false);
  const busy = useRef(false);
  const retry = useRef({ key: '', id: '' });
  async function run(send: () => Promise<void>, fail = setError, preview = '') {
    const guard = preview ? commentLock : busy;
    if (guard.current) return;
    guard.current = true;
    if (preview) setPosting(preview);
    fail('');
    try {
      if (!(await tokenStore.read())) {
        router.push('/(auth)/sign-in');
        return;
      }
      await send();
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Unable to save. Please retry.');
    } finally {
      if (preview) setPosting('');
      guard.current = false;
    }
  }
  function act(action: string, value?: string, onLiked?: () => void) {
    return run(async () => {
      if (['like', 'bookmark', 'repost'].includes(action)) {
        const active =
          action === 'like' ? reel.liked : action === 'bookmark' ? reel.saved : reel.reposted;
        const { data } = await request<{ data: { active: boolean; count: number } }>(
          path + '/' + action,
          { method: active ? 'DELETE' : 'PUT' },
        );
        if (action === 'like' && data.active) onLiked?.();
        update(
          action === 'like'
            ? { likes: data.count, liked: data.active }
            : action === 'bookmark'
              ? { saves: data.count, saved: data.active }
              : { reposted: data.active, reposts: data.count },
        );
      } else if (action === 'follow') {
        const { data } = await request<{ data: { state: Reel['relationship'] } }>(
          '/users/' + reel.creator.id + '/follow',
          { method: reel.relationship === 'none' ? 'PUT' : 'DELETE' },
        );
        update({ relationship: data.state }, true);
      } else if (action === 'share') {
        const message = [reel.caption, 'silm://reels/' + reel.id].filter(Boolean).join('\n');
        if (Platform.OS === 'web' && !navigator.share) {
          await navigator.clipboard.writeText(message);
          setError('Link copied.');
        } else if ((await Share.share({ message })).action !== Share.sharedAction) return;
        const { data } = await request<{ data: { count: number } }>(path + '/shares', {
          method: 'POST',
          body: { client_id: randomUUID() },
        });
        update({ shares: data.count });
      } else if (action === 'edit') {
        const { data } = await request<{ data: Reel }>(path, {
          method: 'PATCH',
          body: { caption: value },
        });
        update({ caption: data.caption ?? '', hashtags: data.hashtags });
      } else if (action === 'delete') {
        await request(path, { method: 'DELETE' });
        dismiss();
      } else if (action === 'report') {
        await request('/reports', {
          method: 'POST',
          body: { target_type: 'reel', target_id: reel.id },
        });
        update({ reported: true });
      } else if (['more', 'less', 'clear'].includes(action)) {
        await request(
          path + '/interest',
          action === 'clear' ? { method: 'DELETE' } : { method: 'PUT', body: { value: action } },
        );
        if (action === 'less') dismiss();
        else update({ interest: action === 'more' ? 'more' : null });
      }
    });
  }
  const submit = () =>
    run(
      async () => {
        const body = draft.trim();
        if (!body) return;
        const key = JSON.stringify([reel.id, body, reply?.id]);
        if (retry.current.key !== key) retry.current = { key, id: randomUUID() };
        const { data } = await request<{ data: CommentRow }>(path + '/comments', {
          method: 'POST',
          body: { body, parent_id: reply?.id, client_id: retry.current.id },
        });
        page.setRows((rows) => [data, ...rows.filter((x) => x.id !== data.id)]);
        update({ comments: reel.comments + 1 });
        retry.current.key = '';
        setReply(null);
        setDraft('');
      },
      setCommentError,
      draft.trim(),
    );
  const heart = (comment: CommentRow) =>
    run(async () => {
      const { data } = await request<{ data: CommentRow }>(
        '/reel-comments/' + comment.id + '/like',
        { method: comment.liked ? 'DELETE' : 'PUT' },
      );
      page.setRows((rows) => rows.map((x) => (x.id === data.id ? data : x)));
    });
  return {
    page,
    error,
    posting,
    commentError,
    setCommentError,
    draft,
    setDraft,
    reply,
    setReply,
    act,
    heart,
    submit,
  };
}
