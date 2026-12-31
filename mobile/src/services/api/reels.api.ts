import { useCommentQueue } from './commentQueue';
import { useRef, useState } from 'react';
import { Platform, Share } from 'react-native';
import { router } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { request } from './client';
import { follow, reactTo, toggleComment } from './reactions';
import { useSocialStore } from '../../store/useSocialStore';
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
  update: (patch: Partial<Reel> | ((current: Reel) => Partial<Reel>), creator?: boolean) => void,
  dismiss: () => void,
) {
  const incrementComments = () => update((current) => ({ comments: current.comments + 1 }));
  const path = '/reels/' + reel.id;
  const page = usePages<CommentRow>(path + '/comments', sheetOpen);
  const [error, setError] = useState('');
  const { pending: posting, submit: enqueue } = useCommentQueue();
  const [commentError, setCommentError] = useState('');
  const [draft, setDraft] = useState('');
  const [reply, setReply] = useState<CommentRow | null>(null);
  const busy = useRef(false);
  async function run(send: () => Promise<void>, fail = setError) {
    const guard = busy;
    if (guard.current) return;
    guard.current = true;
    fail('');
    try {
      if (!useSocialStore.getState().isAuthenticated) {
        router.push('/(auth)/sign-in');
        return;
      }
      await send();
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Unable to save. Please retry.');
    } finally {
      guard.current = false;
    }
  }
  function act(action: string, value?: string, onLiked?: () => void) {
    if (['like', 'bookmark', 'repost'].includes(action))
      return reactTo(path, action, reel, update, onLiked).catch((e) => setError(e.message));
    return run(async () => {
      if (action === 'follow') {
        await follow('/users/' + reel.creator.id + '/follow', reel.relationship, (relationship) =>
          update({ relationship }, true),
        );
      } else if (action === 'share') {
        const message = [reel.caption, 'karaktar://reels/' + reel.id].filter(Boolean).join('\n');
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
    enqueue(
      path,
      draft.trim(),
      reply?.id,
      () => {
        setDraft('');
        setReply(null);
      },
      (data) => {
        page.setRows((old) => [data, ...old.filter((c) => c.id !== data.id)]);
        incrementComments();
      },
      () => {
        setDraft((old) => [draft.trim(), old].filter(Boolean).join('\n'));
      },
      setCommentError,
    );
  const heart = (comment: CommentRow) =>
    toggleComment('/reel-comments/' + comment.id + '/like', comment.liked, (liked) =>
      page.setRows((old) => old.map((c) => (c.id === comment.id ? { ...c, liked } : c))),
    ).catch((e) => setError(e.message));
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
