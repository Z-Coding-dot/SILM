import { useEffect, useState } from 'react';
import { useIsFocused } from 'expo-router';
import { useSocialStore } from '../../store/useSocialStore';
import type { CommunityReel } from '../../types/reel';
import type { CommunityStory } from '../../types/social';
import { request } from './client';
import { type Person, usePages } from './posts.api';

export type StoryRow = Omit<CommunityStory, 'author' | 'image'> & {
  author: Person;
  image: string | null;
  liked: boolean;
  video: string | null;
  owned: boolean;
  created_at: string;
  expires_at: string;
  duration_ms: number | null;
};
type ReelRow = Omit<CommunityReel, 'creator'> & {
  creator: Person;
  liked: boolean;
  saved: boolean;
  reposted: boolean;
};
function person(item: Person) {
  return { ...item, location: '', avatar: item.avatar ?? '' };
}
export function useHomeMedia(signed: boolean) {
  const storyPage = usePages<StoryRow>('/stories');
  const reelPage = usePages<ReelRow>('/reels');
  const [version, reload] = useState(0);
  const [unread, setUnread] = useState(false);
  const [failed, setFailed] = useState(false);
  const focused = useIsFocused();
  useEffect(() => {
    if (!signed || !focused) return;
    const controller = new AbortController();
    request<{ data: { unread: number } }>('/conversations/unread', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setUnread(data.unread > 0);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [signed, version, focused]);
  useEffect(() => {
    if (storyPage.loading || storyPage.error) return;
    useSocialStore.setState({
      stories: storyPage.rows.map((s) => ({
        ...s,
        image: s.image ?? '',
        author: person(s.author),
        caption: s.caption ?? '',
        place: s.place ?? '',
      })),
      likedStoryIds: storyPage.rows.filter((s) => s.liked).map((s) => s.id),
    });
  }, [storyPage.rows, storyPage.loading, storyPage.error]);
  useEffect(() => {
    if (reelPage.loading || reelPage.error) return;
    const rows = reelPage.rows;
    useSocialStore.setState({
      reels: rows.map((r) => ({
        ...r,
        creator: person(r.creator),
        thumbnailUri: r.thumbnailUri ?? '',
        caption: r.caption ?? '',
        audioTitle: r.audioTitle ?? '',
      })),
      likedReelIds: rows.filter((r) => r.liked).map((r) => r.id),
      savedReelIds: rows.filter((r) => r.saved).map((r) => r.id),
      repostedReelIds: rows.filter((r) => r.reposted).map((r) => r.id),
    });
  }, [reelPage.rows, reelPage.error, reelPage.loading]);
  return {
    storyPage,
    reelPage,
    unread: signed && unread,
    failed: signed && failed,
    refresh() {
      void storyPage.refresh();
      void reelPage.refresh();
      reload((v) => v + 1);
    },
  };
}
