import { request } from './client';
import type { Account } from './auth.api';
import { useSocialStore } from '../../store/useSocialStore';

export async function saveProfile(input: {
  name: string;
  username: string;
  bio: string;
  avatar_id?: string;
}) {
  const { data } = await request<{ data: Account }>('/me', { method: 'PATCH', body: input });
  useSocialStore.setState({
    displayName: data.name,
    username: data.username,
    bio: data.bio ?? '',
    avatarUri: data.avatar ?? '',
  });
  return data;
}
