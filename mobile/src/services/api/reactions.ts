import { sessionVersion } from './token';
import { useSocialStore } from '../../store/useSocialStore';
import { router } from 'expo-router';
import { request } from './client';
type Counts = {
  liked: boolean;
  likes: number;
  saved: boolean;
  saves?: number;
  reposted: boolean;
  reposts?: number;
};
const actions = new Map<string, { desired: boolean; confirmed: boolean; count: number }>();
export async function reactTo(
  path: string,
  action: string,
  item: Counts,
  update: (patch: Partial<Counts>) => void,
  onLiked?: () => void,
) {
  if (!useSocialStore.getState().isAuthenticated) {
    router.push('/(auth)/sign-in');
    return;
  }
  const like = action === 'like',
    save = action === 'bookmark';
  const active = like ? item.liked : save ? item.saved : item.reposted;
  const count = (like ? item.likes : save ? item.saves : item.reposts) ?? 0;
  const apply = (enabled: boolean, total: number) =>
    update(
      like
        ? { liked: enabled, likes: total }
        : save
          ? { saved: enabled, saves: total }
          : { reposted: enabled, reposts: total },
    );
  const session = sessionVersion();
  const key = path + '/' + action;
  const existing = actions.get(key);
  const state = existing ?? { desired: active, confirmed: active, count };
  state.desired = !state.desired;
  apply(state.desired, Math.max(0, state.count + Number(state.desired) - Number(state.confirmed)));
  if (like && state.desired) onLiked?.();
  if (existing) return;
  actions.set(key, state);
  try {
    do {
      const target = state.desired;
      const { data } = await request<{ data: { active: boolean; count: number } }>(key, {
        method: target ? 'PUT' : 'DELETE',
      });
      if (session !== sessionVersion()) return;
      state.confirmed = data.active;
      state.count = data.count;
      if (state.desired === target) break;
    } while (state.desired !== state.confirmed);
    apply(state.confirmed, state.count);
  } catch (error) {
    apply(state.confirmed, state.count);
    throw error;
  } finally {
    actions.delete(key);
  }
}

type Relation = 'pending' | 'following' | 'none';
const follows = new Map<string, { desired: boolean; confirmed: Relation }>();
export async function follow(
  path: string,
  previous: 'pending' | 'following' | 'none',
  apply: (value: 'pending' | 'following' | 'none') => void,
) {
  const session = sessionVersion();
  const current = follows.get(path);
  const state = current ?? { desired: previous !== 'none', confirmed: previous };
  state.desired = !state.desired;
  apply(state.desired ? 'following' : 'none');
  if (current) return;
  follows.set(path, state);
  try {
    while (state.desired !== (state.confirmed !== 'none')) {
      const target = state.desired;
      const { data } = await request<{ data: { state: Relation } }>(path, {
        method: state.desired ? 'PUT' : 'DELETE',
      });
      if (session !== sessionVersion()) return;
      state.confirmed = data.state;
      if (target === state.desired) break;
    }
    apply(state.confirmed);
  } catch (e) {
    apply(state.confirmed);
    throw e;
  } finally {
    follows.delete(path);
  }
}

export async function toggleComment(path: string, liked: boolean, apply: (value: boolean) => void) {
  if (!useSocialStore.getState().isAuthenticated) {
    router.push('/(auth)/sign-in');
    return;
  }
  const session = sessionVersion();
  const current = actions.get(path);
  const state = current ?? { desired: liked, confirmed: liked, count: 0 };
  state.desired = !state.desired;
  apply(state.desired);
  if (current) return;
  actions.set(path, state);
  try {
    while (state.desired !== state.confirmed) {
      const target = state.desired;
      await request(path, { method: target ? 'PUT' : 'DELETE' });
      if (session !== sessionVersion()) return;
      state.confirmed = target;
    }
  } catch (e) {
    apply(state.confirmed);
    throw e;
  } finally {
    actions.delete(path);
  }
}
