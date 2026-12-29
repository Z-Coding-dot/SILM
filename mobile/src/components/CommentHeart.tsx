import { Ionicons } from '@expo/vector-icons';
import { Pressable } from 'react-native';
import { useColors } from '../theme/tokens';
export function CommentHeart({
  active,
  onToggle,
}: {
  id: string;
  active: boolean;
  onToggle: () => void;
}) {
  const colors = useColors();
  const liked = active;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: liked }}
      accessibilityLabel={liked ? 'Unlike comment' : 'Like comment'}
      hitSlop={8}
      style={{ padding: 5 }}
      onPress={onToggle}
    >
      <Ionicons
        name={liked ? 'heart' : 'heart-outline'}
        size={19}
        color={liked ? '#FF3040' : colors.muted}
      />
    </Pressable>
  );
}
