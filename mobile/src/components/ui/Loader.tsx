import { useEffect, useState } from 'react';
import { Animated, View, Platform } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useColors } from '../../theme/tokens';

export function Loader({ light = false }: { light?: boolean }) {
  const colors = useColors();
  const [progress] = useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const wave = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1100,
        useNativeDriver: Platform.OS !== 'web',
        isInteraction: false,
      }),
    );
    wave.start();
    return () => wave.stop();
  }, [progress, reduced]);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={{
        flexDirection: 'row',
        gap: 5,
        alignSelf: 'center',
        alignItems: 'center',
        height: 34,
      }}
    >
      {[0, 1, 2].map((i) => {
        const inputRange = [i * 0.14, i * 0.14 + 0.25, i * 0.14 + 0.5];
        return (
          <Animated.View
            key={i}
            style={{
              width: 7,
              height: 7,
              borderRadius: 4,
              backgroundColor: light ? '#fff' : colors.brand,
              opacity: reduced
                ? 1
                : progress.interpolate({
                    inputRange,
                    outputRange: [0.35, 1, 0.35],
                    extrapolate: 'clamp',
                  }),
              transform: [
                {
                  translateY: reduced
                    ? 0
                    : progress.interpolate({
                        inputRange,
                        outputRange: [0, -5, 0],
                        extrapolate: 'clamp',
                      }),
                },
              ],
            }}
          />
        );
      })}
    </View>
  );
}
