import { Alert, Share } from 'react-native';
import { useSocialStore } from '../store/useSocialStore';
import type { FeedPost } from '../types/social';

export async function sharePost(
  post: Pick<FeedPost, 'id' | 'author' | 'caption'>,
  record?: () => Promise<void>,
) {
  try {
    const result = await Share.share({ message: post.author.name + ': ' + post.caption });
    if (result.action !== Share.sharedAction) return;
    if (record) {
      await record();
      return;
    }
    useSocialStore.setState((state) => ({
      posts: state.posts.map((item) =>
        item.id === post.id ? { ...item, shares: (item.shares ?? 0) + 1 } : item,
      ),
    }));
  } catch {
    Alert.alert('Unable to share post', 'Please try again.');
  }
}
