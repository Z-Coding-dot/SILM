import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { CommunityStory } from '../types/social';

import type { CommunityReel } from '../types/reel';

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
  stories: CommunityStory[];
  reels: CommunityReel[];
  displayName: string;
  username: string;
  bio: string;
  avatarUri: string;
  preferences: SocialPreferences;
  hasOnboarded: boolean;
  isGuest: boolean;
  isAuthenticated: boolean;
  setAppearance: (value: SocialPreferences['appearance']) => void;
  setOnboarded: () => void;
  setGuest: () => void;
  signOut: () => void;
};

export const useSocialStore = create<SocialState>()(
  persist(
    (set, _get, api): SocialState => ({
      stories: [],
      reels: [],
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
      setAppearance: (appearance) =>
        set((state) => ({ preferences: { ...state.preferences, appearance } })),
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
