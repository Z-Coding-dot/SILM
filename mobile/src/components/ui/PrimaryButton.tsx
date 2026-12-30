import { Loader } from './Loader';
import * as Haptics from 'expo-haptics';
import { Pressable, Text, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { createThemedStyles, radius } from '../../theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PrimaryButton({
  title,
  onPress,
  variant = 'primary',
  busy = false,
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'glass';
  busy?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const styles = useStyles();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      disabled={disabled || busy}
      onPressIn={() => {
        // Reanimated shared values are intentionally mutable in event handlers.
        // eslint-disable-next-line react-hooks/immutability
        scale.value = withSpring(0.97, { damping: 16, stiffness: 260 });
      }}
      onPressOut={() => {
        // eslint-disable-next-line react-hooks/immutability
        scale.value = withSpring(1, { damping: 13, stiffness: 240 });
      }}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={[
        styles.button,
        variant === 'secondary' && styles.secondary,
        variant === 'glass' && styles.glass,
        disabled && !busy && styles.disabled,
        animatedStyle,
        style,
      ]}
    >
      {busy ? (
        <Loader light={variant === 'primary'} />
      ) : (
        <Text style={[styles.text, variant !== 'primary' && styles.secondaryText]}>{title}</Text>
      )}
    </AnimatedPressable>
  );
}

const useStyles = createThemedStyles((colors) => ({
  button: {
    minHeight: 51,
    borderRadius: radius.md,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand,
  },
  secondary: { backgroundColor: colors.brandSoft },
  glass: {
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassEdge,
  },
  disabled: { opacity: 0.48 },
  text: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  secondaryText: { color: colors.brandDeep },
}));
