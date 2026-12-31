import { Platform, Share } from 'react-native';
import type { FeedPost } from '../types/social';

export async function sharePost(
  post: Pick<FeedPost, 'id' | 'author' | 'caption'>,
  record: () => Promise<void>,
) {
  const message = post.author.name + ': ' + post.caption + '\nkaraktar://post/' + post.id;
  if (Platform.OS === 'web' && !navigator.share) await navigator.clipboard.writeText(message);
  else if ((await Share.share({ message })).action !== Share.sharedAction) return;
  await record();
}
