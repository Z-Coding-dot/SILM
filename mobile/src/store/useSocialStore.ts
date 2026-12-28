import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { CommunityStory, CommunityUser, FeedPost } from '../types/social';

import type { CommunityReel } from '../types/reel';

export type SocialNotification = {
  id: string;
  kind: 'like' | 'follow' | 'comment' | 'mention' | 'story';
  user: CommunityUser;
  detail: string;
  time: string;
  read: boolean;
  postId?: string;
};

export type ChatMessage = {
  id: string;
  text: string;
  mine: boolean;
  time: string;
  image?: string;
  reelId?: string;
};
export type SocialPreferences = {
  pushNotifications: boolean;
  emailUpdates: boolean;
  appearance: 'system' | 'light' | 'dark';
  privateAccount: boolean;
  showActivity: boolean;
  allowMentions: boolean;
  messageRequests: boolean;
};

type SocialState = {
  posts: FeedPost[];
  stories: CommunityStory[];
  reels: CommunityReel[];
  dismissedReelIds: string[];
  likedStoryIds: string[];
  toggleStoryLike: (id: string) => void;
  repostedReelIds: string[];
  repostedPostIds: string[];
  togglePostRepost: (id: string) => void;
  likedCommentIds: string[];
  interestedPostIds: string[];
  hiddenPostIds: string[];
  reportedPostIds: string[];
  toggleRepost: (id: string) => void;
  toggleCommentLike: (key: string) => void;
  editPost: (id: string, caption: string) => void;
  deletePost: (id: string) => void;
  setPostInterest: (id: string, interest: 'more' | 'less' | 'clear') => void;
  reportPost: (id: string) => void;
  likedReelIds: string[];
  savedReelIds: string[];
  reelComments: Record<string, string[]>;
  reportedReelIds: string[];
  likedIds: string[];
  savedIds: string[];
  followedIds: string[];
  comments: Record<string, string[]>;
  addedCommentCounts: Record<string, number>;
  addedReelCommentCounts: Record<string, number>;
  notifications: SocialNotification[];
  messages: Record<string, ChatMessage[]>;
  unreadMessages: Record<string, number>;
  displayName: string;
  username: string;
  bio: string;
  avatarUri: string;
  preferences: SocialPreferences;
  hasOnboarded: boolean;
  isGuest: boolean;
  isAuthenticated: boolean;
  toggleLike: (id: string) => void;
  toggleSave: (id: string) => void;
  toggleFollow: (id: string) => void;
  addComment: (postId: string, message: string) => void;
  addReelComment: (reelId: string, message: string) => void;
  toggleReelLike: (id: string) => void;
  toggleReelSave: (id: string) => void;
  editReel: (id: string, caption: string) => void;
  dismissReel: (id: string) => void;
  reportReel: (id: string) => void;
  addReel: (
    videoUri: string,
    thumbnailUri: string,
    caption: string,
    durationMs: number,
    place?: string,
  ) => void;
  addPost: (
    caption: string,
    image?: string,
    place?: string,
    audience?: 'Everyone' | 'Followers',
    photoRatio?: number,
  ) => void;
  addStory: (image: string, caption: string) => void;
  markStoryViewed: (id: string) => void;
  markNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  editProfile: (displayName: string, bio: string, username?: string) => void;
  setAvatar: (uri: string) => void;
  setPreference: (key: keyof SocialPreferences, value: boolean) => void;
  setAppearance: (value: SocialPreferences['appearance']) => void;
  sendMessage: (userId: string, message: string, reelId?: string) => void;
  sendPhotoMessage: (userId: string, image: string, reelId?: string) => void;
  markMessagesRead: (userId: string) => void;
  setOnboarded: () => void;
  setGuest: () => void;
  signOut: () => void;
};

export const useSocialStore = create<SocialState>()(
  persist(
    (set, _get, api): SocialState => ({
      posts: [],
      stories: [],
      reels: [],
      dismissedReelIds: [],
      likedStoryIds: [],
      repostedReelIds: [],
      repostedPostIds: [],
      likedCommentIds: [],
      interestedPostIds: [],
      hiddenPostIds: [],
      reportedPostIds: [],
      likedReelIds: [],
      savedReelIds: [],
      reelComments: {},
      reportedReelIds: [],
      likedIds: [],
      savedIds: [],
      followedIds: [],
      comments: {},
      addedCommentCounts: {},
      addedReelCommentCounts: {},
      notifications: [],
      messages: {},
      unreadMessages: {},
      displayName: '',
      username: '',
      bio: '',
      avatarUri: '',
      preferences: {
        pushNotifications: true,
        emailUpdates: false,
        appearance: 'system',
        privateAccount: false,
        showActivity: true,
        allowMentions: true,
        messageRequests: true,
      },
      hasOnboarded: false,
      isGuest: false,
      isAuthenticated: false,
      togglePostRepost: (id) =>
        set(({ repostedPostIds: ids }) => ({
          repostedPostIds: ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids],
        })),
      toggleRepost: (id) =>
        set(({ repostedReelIds: ids }) => ({
          repostedReelIds: ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids],
        })),
      toggleCommentLike: (key) =>
        set(({ likedCommentIds: ids }) => ({
          likedCommentIds: ids.includes(key) ? ids.filter((x) => x !== key) : [...ids, key],
        })),
      editPost: (id, caption) =>
        set((state) => ({
          posts: state.posts.map((p) =>
            p.id === id && p.author.id === 'you' && caption.trim()
              ? { ...p, caption: caption.trim() }
              : p,
          ),
        })),
      deletePost: (id) =>
        set((state) => {
          if (!state.posts.some((p) => p.id === id && p.author.id === 'you')) return state;
          const comments = { ...state.comments };
          delete comments[id];
          const counts = { ...state.addedCommentCounts };
          delete counts[id];
          return {
            posts: state.posts.filter((p) => p.id !== id),
            comments,
            addedCommentCounts: counts,
            likedIds: state.likedIds.filter((x) => x !== id),
            savedIds: state.savedIds.filter((x) => x !== id),
            repostedPostIds: state.repostedPostIds.filter((x) => x !== id),
            likedCommentIds: state.likedCommentIds.filter((x) => !x.startsWith('post:' + id + ':')),
          };
        }),
      setPostInterest: (id, interest) =>
        set((state) => ({
          interestedPostIds: [
            ...(interest === 'more' ? [id] : []),
            ...state.interestedPostIds.filter((x) => x !== id),
          ],
          hiddenPostIds: [
            ...(interest === 'less' ? [id] : []),
            ...state.hiddenPostIds.filter((x) => x !== id),
          ],
        })),
      reportPost: (id) =>
        set((state) => ({ reportedPostIds: [...new Set([...state.reportedPostIds, id])] })),
      toggleLike: (id) =>
        set((state) => ({
          likedIds: state.likedIds.includes(id)
            ? state.likedIds.filter((item) => item !== id)
            : [...state.likedIds, id],
        })),
      toggleSave: (id) =>
        set((state) => ({
          savedIds: state.savedIds.includes(id)
            ? state.savedIds.filter((item) => item !== id)
            : [...state.savedIds, id],
        })),
      toggleFollow: (id) =>
        set((state) => ({
          followedIds: state.followedIds.includes(id)
            ? state.followedIds.filter((item) => item !== id)
            : [...state.followedIds, id],
        })),
      addComment: (postId, message) =>
        set((state) => ({
          comments: { ...state.comments, [postId]: [...(state.comments[postId] ?? []), message] },
          addedCommentCounts: {
            ...state.addedCommentCounts,
            [postId]: (state.addedCommentCounts[postId] ?? 0) + 1,
          },
        })),
      addReelComment: (reelId, message) =>
        set((state) => ({
          reelComments: {
            ...state.reelComments,
            [reelId]: [...(state.reelComments[reelId] ?? []), message],
          },
          addedReelCommentCounts: {
            ...state.addedReelCommentCounts,
            [reelId]: (state.addedReelCommentCounts[reelId] ?? 0) + 1,
          },
        })),
      toggleStoryLike: (id) =>
        set(({ likedStoryIds: ids }) => ({
          likedStoryIds: ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
        })),
      toggleReelLike: (id) =>
        set((state) => ({
          likedReelIds: state.likedReelIds.includes(id)
            ? state.likedReelIds.filter((item) => item !== id)
            : [...state.likedReelIds, id],
        })),
      toggleReelSave: (id) =>
        set((state) => ({
          savedReelIds: state.savedReelIds.includes(id)
            ? state.savedReelIds.filter((item) => item !== id)
            : [...state.savedReelIds, id],
        })),
      editReel: (id, caption) =>
        set((state) => ({
          reels: state.reels.map((item) =>
            item.id === id && item.creator.id === 'you'
              ? { ...item, caption: caption.trim() }
              : item,
          ),
        })),
      dismissReel: (id) =>
        set((state) => ({
          reels: state.reels.filter((item) => item.id !== id),
          dismissedReelIds: [...new Set([...state.dismissedReelIds, id])],
        })),
      reportReel: (id) =>
        set((state) => ({ reportedReelIds: [...new Set([...state.reportedReelIds, id])] })),
      addReel: (videoUri, thumbnailUri, caption, durationMs, place) => {
        if (
          !videoUri.trim() ||
          !thumbnailUri.trim() ||
          !Number.isFinite(durationMs) ||
          durationMs <= 0 ||
          durationMs > 100000
        )
          return;
        set((state) => ({
          reels: [
            {
              id: `reel-${Date.now()}`,
              creator: {
                id: 'you',
                location: '',
                name: state.displayName,
                handle: state.username,
                avatar: state.avatarUri,
              },
              videoUri,
              thumbnailUri,
              caption,
              place,
              hashtags: [],
              durationMs,
              views: 0,
              likes: 0,
              comments: 0,
              audioTitle: `Original audio · ${state.displayName}`,
            },
            ...state.reels,
          ],
        }));
      },
      addPost: (caption, image, place = 'Mazar-i-Sharif', audience = 'Everyone', photoRatio) =>
        set((state) => ({
          posts: [
            {
              id: `local-${Date.now()}`,
              author: {
                id: 'you',
                location: '',
                name: state.displayName,
                handle: state.username,
                avatar: state.avatarUri,
              },
              image: image ?? '',
              caption,
              place,
              audience,
              photoRatio,
              time: 'just now',
              likes: 0,
              comments: 0,
            },
            ...state.posts,
          ],
        })),
      addStory: (image, caption) =>
        set((state) => ({
          stories: [
            {
              id: 'you',
              author: {
                id: 'you',
                location: '',
                name: state.displayName,
                handle: state.username,
                avatar: state.avatarUri,
              },
              image,
              caption,
              place: '',
              viewed: false,
            },
            ...state.stories.filter((story) => story.id !== 'you'),
          ],
        })),
      markStoryViewed: (id) =>
        set((state) => {
          const target = state.stories.find((story) => story.id === id);
          if (!target || target.viewed) return state;
          return {
            stories: state.stories.map((story) =>
              story.id === id ? { ...story, viewed: true } : story,
            ),
          };
        }),
      markNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((notification) => ({
            ...notification,
            read: true,
          })),
        })),
      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((notification) =>
            notification.id === id ? { ...notification, read: true } : notification,
          ),
        })),
      editProfile: (displayName, bio, username) =>
        set((state) => ({ displayName, bio, username: username ?? state.username })),
      setAvatar: (avatarUri) => set({ avatarUri }),
      setPreference: (key, value) =>
        set((state) => ({ preferences: { ...state.preferences, [key]: value } })),
      setAppearance: (appearance) =>
        set((state) => ({ preferences: { ...state.preferences, appearance } })),
      sendMessage: (userId, text, reelId) =>
        set((state) => ({
          messages: {
            ...state.messages,
            [userId]: [
              ...(state.messages[userId] ?? []),
              {
                id: `message-${Date.now()}`,
                reelId,
                text,
                mine: true,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ],
          },
        })),
      sendPhotoMessage: (userId, image, reelId) =>
        set((state) => ({
          messages: {
            ...state.messages,
            [userId]: [
              ...(state.messages[userId] ?? []),
              {
                id: `photo-${Date.now()}`,
                reelId,
                text: 'Photo',
                image,
                mine: true,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ],
          },
        })),
      markMessagesRead: (userId) =>
        set((state) => ({ unreadMessages: { ...state.unreadMessages, [userId]: 0 } })),
      setOnboarded: () => set({ hasOnboarded: true }),
      setGuest: () => set({ hasOnboarded: true, isGuest: true, isAuthenticated: false }),
      signOut: () =>
        set((state) => ({
          ...api.getInitialState(),
          hasOnboarded: state.hasOnboarded,
          preferences: {
            ...api.getInitialState().preferences,
            appearance: state.preferences.appearance,
          },
        })),
    }),
    {
      name: 'koprik-local-state',
      storage: createJSONStorage(() => AsyncStorage),
      // Never hydrate legacy demo content, account data, or guest authentication.
      partialize: (state) => ({
        hasOnboarded: state.hasOnboarded,
        preferences: { appearance: state.preferences.appearance },
      }),
      merge: (stored, current) => {
        const saved = stored as Partial<SocialState> | undefined;
        return {
          ...current,
          hasOnboarded: saved?.hasOnboarded === true,
          preferences: {
            ...current.preferences,
            appearance: saved?.preferences?.appearance ?? 'system',
          },
        };
      },
    },
  ),
);
