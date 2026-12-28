import { Ionicons } from '@expo/vector-icons';
import { Pressable } from 'react-native';
import { useColors } from '../theme/tokens';
import { useSocialStore } from '../store/useSocialStore';
export function CommentHeart({
  id,
  active,
  onToggle,
}: {
  id: string;
  active?: boolean;
  onToggle?: () => void;
}) {
  const colors = useColors();
  const local = useSocialStore((s) => s.likedCommentIds.includes(id));
  const liked = active ?? local;
  const toggle = useSocialStore((s) => s.toggleCommentLike);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: liked }}
      accessibilityLabel={liked ? 'Unlike comment' : 'Like comment'}
      hitSlop={8}
      style={{ padding: 5 }}
      onPress={onToggle ?? (() => toggle(id))}
    >
      <Ionicons
        name={liked ? 'heart' : 'heart-outline'}
        size={19}
        color={liked ? '#FF3040' : colors.muted}
      />
    </Pressable>
  );
}
