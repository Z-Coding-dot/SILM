import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

export function SwipePhoto({
  uri,
  onClose,
  onZoom,
  children,
}: {
  uri?: string;
  onClose: () => void;
  onZoom?: (zoomed: boolean) => void;
  children?: ReactNode;
}) {
  const { height } = useWindowDimensions();
  const [zoomed, setZoomed] = useState(false);
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const pinching = useSharedValue(false);
  const closing = useSharedValue(false);
  const updateZoom = (value: boolean) => {
    setZoomed(value);
    onZoom?.(value);
  };
  const pinch = Gesture.Pinch()
    .enabled(!!uri)
    .onStart(() => {
      'worklet';
      pinching.set(true);
      startScale.set(scale.get());
    })
    .onUpdate((e) => {
      'worklet';
      scale.set(Math.max(1, Math.min(4, startScale.get() * e.scale)));
    })
    .onFinalize(() => {
      'worklet';
      if (!pinching.get()) return;
      pinching.set(false);
      const enlarged = scale.get() > 1.01;
      if (!enlarged) {
        scale.set(1);
        x.set(withSpring(0));
        y.set(withSpring(0));
      }
      scheduleOnRN(updateZoom, enlarged);
    });
  const pan = Gesture.Pan().maxPointers(1);
  if (!zoomed) pan.activeOffsetY([-10, 10]).failOffsetX([-18, 18]);
  pan
    .onStart(() => {
      'worklet';
      startX.set(x.get());
      startY.set(y.get());
    })
    .onUpdate((e) => {
      'worklet';
      if (pinching.get() || closing.get()) return;
      if (zoomed) x.set(startX.get() + e.translationX);
      y.set(startY.get() + e.translationY);
    })
    .onEnd((e, success) => {
      'worklet';
      if (!success) return;
      if (zoomed || pinching.get() || scale.get() > 1.01 || closing.get() || e.numberOfPointers > 1)
        return;
      const dy = e.translationY;
      if (
        Math.abs(dy) > Math.abs(e.translationX) * 1.2 &&
        (Math.abs(dy) > Math.min(100, height * 0.13) ||
          (Math.abs(dy) > 28 && Math.abs(e.velocityY) > 750))
      ) {
        closing.set(true);
        y.set(
          withTiming(Math.sign(dy) * height, { duration: 155 }, (finished) => {
            if (finished) scheduleOnRN(onClose);
          }),
        );
      }
    })
    .onFinalize(() => {
      'worklet';
      if (!zoomed && !closing.get() && !pinching.get())
        y.set(withSpring(0, { damping: 22, stiffness: 240 }));
    });
  const doubleTap = Gesture.Tap()
    .enabled(!!uri)
    .numberOfTaps(2)
    .maxDistance(12)
    .onEnd((_, success) => {
      'worklet';
      if (!success || closing.get()) return;
      scale.set(withTiming(zoomed ? 1 : 2, { duration: 180 }));
      x.set(withTiming(0));
      y.set(withTiming(0));
      scheduleOnRN(updateZoom, !zoomed);
    });
  const gesture = Gesture.Simultaneous(pinch, pan, doubleTap);
  const motion = useAnimatedStyle(() => ({
    opacity: scale.get() > 1 ? 1 : Math.max(0, 1 - Math.abs(y.get()) / height),
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));
  return (
    <GestureDetector gesture={gesture}>
      <View
        collapsable={false}
        style={styles.frame}
        accessible
        accessibilityLabel="Full screen photo"
        accessibilityHint="Swipe up or down to close"
        onAccessibilityEscape={onClose}
        accessibilityActions={[{ name: 'activate', label: 'Close photo' }]}
        onAccessibilityAction={onClose}
      >
        <Animated.View pointerEvents={uri ? 'none' : 'auto'} style={[styles.frame, motion]}>
          {uri ? (
            <Image
              source={{ uri }}
              contentFit="contain"
              transition={120}
              style={StyleSheet.absoluteFill}
            />
          ) : (
            children
          )}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
const styles = StyleSheet.create({
  frame: { flex: 1, width: '100%', overflow: 'hidden', justifyContent: 'center' },
});
