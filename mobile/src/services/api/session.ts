import { useSocialStore } from '../../store/useSocialStore';
import type { Account } from './auth.api';

export function activateAccount(account: Account) {
  useSocialStore.setState({
    displayName: account.name,
    username: account.username,
    bio: account.bio ?? '',
    avatarUri: account.avatar ?? '',
    isAuthenticated: true,
    isGuest: false,
    hasOnboarded: true,
    stories: [],
    reels: [],
  });
}
