import { useReducedMotion } from 'react-native-reanimated';
import { Stack } from 'expo-router';
import { motion, useColors } from '../../src/theme/tokens';

export default function AuthLayout() {
  const colors = useColors();
  const reduced = useReducedMotion();
  return (
    <Stack
      screenOptions={{
        navigationBarHidden: true,
        autoHideHomeIndicator: true,
        headerShown: false,
        animation: reduced ? 'none' : 'slide_from_right',
        animationDuration: motion.standard,
        contentStyle: { backgroundColor: colors.canvas },
      }}
    />
  );
}
