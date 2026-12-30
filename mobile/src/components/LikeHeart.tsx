import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

export function useLikeHeart() {
  const phase = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(phase.value, [0, 0.15, 0.58, 1], [0, 1, 1, 0]),
    transform: [
      { scale: interpolate(phase.value, [0, 0.15, 0.32, 0.65, 1], [0.42, 0.89, 1, 1, 1.06]) },
    ],
  }));
  function show() {
    phase.set(0);
    phase.set(withTiming(1, { duration: 760, easing: Easing.linear }));
  }
  const overlay = (
    <Animated.View
      testID="like-heart"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.center, style]}
    >
      <Ionicons name="heart" color="#ff304f" size={96} style={styles.shadow} />
    </Animated.View>
  );
  return { show, overlay };
}
const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  shadow: {
    textShadowColor: 'rgba(60,0,12,0.25)',
    textShadowRadius: 12,
    textShadowOffset: { width: 0, height: 4 },
  },
});
