import { Feather } from '@expo/vector-icons';
import { Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useColors } from '../theme/tokens';

export function RepostButton({
  children,
  active,
  onPress,
  video = false,
}: {
  active: boolean;
  children?: React.ReactNode;
  onPress: () => void;
  video?: boolean;
}) {
  const colors = useColors();
  const progress = useSharedValue(1);
  const circle = useAnimatedStyle(() => ({
    transform: [{ scale: progress.get() }, { rotate: (progress.get() - 1) * 180 + 'deg' }],
  }));
  const tick = useAnimatedStyle(() => ({ opacity: withTiming(active ? 1 : 0) }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={active ? 'Undo repost' : 'Repost'}
      accessibilityState={{ selected: active }}
      style={{
        minWidth: video ? 48 : 44,
        minHeight: video ? 44 : 50,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      onPress={() => {
        if (!active) {
          progress.set(0.3);
          progress.set(withSpring(1, { damping: 12, stiffness: 180 }));
        }
        onPress();
      }}
    >
      <Animated.View
        style={[
          {
            width: 30,
            height: video ? 30 : 26,
            alignItems: 'center',
            justifyContent: 'center',
          },
          circle,
        ]}
      >
        <Feather name="repeat" size={video ? 23 : 20} color={video ? '#FFF' : colors.ink} />
        <Animated.View style={[{ position: 'absolute' }, tick]}>
          <Feather
            name="check"
            color={video ? '#FFF' : colors.activePostIcon}
            size={video ? 12 : 11}
            style={
              video && {
                textShadowColor: '#000',
                textShadowOffset: { width: 0, height: 0 },
                textShadowRadius: 2,
              }
            }
          />
        </Animated.View>
      </Animated.View>
      {children}
    </Pressable>
  );
}
