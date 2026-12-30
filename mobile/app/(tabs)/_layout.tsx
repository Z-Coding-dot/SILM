import { useReducedMotion } from 'react-native-reanimated';
import { Easing } from 'react-native';
import { Tabs } from 'expo-router';
import { motion, useColors } from '../../src/theme/tokens';
import { LiquidTabBar } from '../../src/components/navigation/LiquidTabBar';

export default function TabLayout() {
  const colors = useColors();
  const reduced = useReducedMotion();
  return (
    <Tabs
      backBehavior="history"
      tabBar={(props) =>
        props.state.routes[props.state.index].name === 'create' ? null : <LiquidTabBar {...props} />
      }
      screenOptions={{
        headerShown: false,
        animation: reduced ? 'none' : 'fade',
        transitionSpec: reduced
          ? undefined
          : {
              animation: 'timing',
              config: { duration: motion.standard, easing: Easing.inOut(Easing.quad) },
            },
        tabBarActiveTintColor: colors.brand,
        sceneStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="reels" options={{ title: 'Reels' }} />
      <Tabs.Screen name="create" options={{ title: 'Create' }} />
      <Tabs.Screen name="notifications" options={{ title: 'Activity' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore', href: null }} />
    </Tabs>
  );
}
