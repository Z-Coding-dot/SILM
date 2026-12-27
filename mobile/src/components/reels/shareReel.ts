import { Alert, Share } from 'react-native';
import { useSocialStore } from '../../store/useSocialStore';
import type { CommunityReel } from '../../types/reel';

export async function shareReel(reel: CommunityReel) {
  try {
    const result = await Share.share({ message: reel.caption + '\n' + reel.videoUri });
    if (result.action !== Share.sharedAction) return;
    useSocialStore.setState((state) => ({
      reels: state.reels.map((item) =>
        item.id === reel.id ? { ...item, shares: (item.shares ?? 0) + 1 } : item,
      ),
    }));
  } catch {
    Alert.alert('Unable to share reel', 'Please try again.');
  }
}
