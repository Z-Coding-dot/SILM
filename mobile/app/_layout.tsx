import { CopyNotice } from '../src/components/ui/CopyableText';
import { useAppPresence } from '../src/services/api/presence';
import { useReducedMotion } from 'react-native-reanimated';
import { motion } from '../src/theme/tokens';
import { SocialNotice } from '../src/components/ui/SocialNotice';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { useDeviceNotifications } from '../src/services/api/devices';
import { onInvalidSession } from '../src/services/api/client';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, usePathname } from 'expo-router';
import { useStartup } from '../src/services/api/useStartup';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Appearance, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import '../global.css';

import { useColorScheme } from '@/components/useColorScheme';
import { useSocialStore } from '../src/store/useSocialStore';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

if (Platform.OS === 'web' && typeof window !== 'undefined' && window.opener)
  WebBrowser.maybeCompleteAuthSession();
export const unstable_settings = {
  anchor: 'index',
};

export default function RootLayout() {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const fade = { animation: reduced ? ('none' as const) : ('fade' as const) };
  const [firstPath] = useState(pathname);
  const hydrated = useSyncExternalStore(
    useSocialStore.persist.onFinishHydration,
    useSocialStore.persist.hasHydrated,
    () => false,
  );
  useStartup(hydrated && firstPath !== '/', 0);
  useDeviceNotifications();
  useAppPresence();
  useEffect(
    () =>
      onInvalidSession(() => {
        const store = useSocialStore.getState();
        if (!store.isAuthenticated) return;
        store.signOut();
        router.replace('/(auth)/sign-in');
      }),
    [],
  );
  const colorScheme = useColorScheme();
  const appearance = useSocialStore((state) => state.preferences.appearance);
  useEffect(() => {
    if (Platform.OS !== 'web')
      Appearance.setColorScheme(appearance === 'system' ? 'auto' : appearance);
    if (Platform.OS === 'web') {
      const root = document.documentElement;
      if (appearance === 'system') delete root.dataset.karaktarTheme;
      else root.dataset.karaktarTheme = appearance;
    }
  }, [appearance]);
  const activeScheme = appearance === 'system' ? colorScheme : appearance;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={activeScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <StatusBar
          style={
            activeScheme === 'dark' ||
            pathname === '/post/image' ||
            pathname === '/reels' ||
            pathname.startsWith('/reels/')
              ? 'light'
              : 'dark'
          }
        />
        <Stack
          screenOptions={{
            headerShown: false,
            navigationBarHidden: true,
            autoHideHomeIndicator: true,
            animation: reduced ? 'none' : 'slide_from_right',
            animationDuration: motion.standard,
          }}
        >
          <Stack.Screen name="index" options={fade} />
          <Stack.Screen
            name="stories/create"
            options={{ animation: reduced ? 'none' : 'slide_from_bottom' }}
          />
          <Stack.Screen name="onboarding" options={fade} />
          <Stack.Screen name="(auth)" options={fade} />
          <Stack.Screen name="(tabs)" options={fade} />
          <Stack.Screen
            name="stories/[id]"
            options={{ presentation: 'fullScreenModal', ...fade }}
          />
          <Stack.Screen name="reels/[id]" options={{ presentation: 'fullScreenModal', ...fade }} />
          <Stack.Screen name="messages/index" />
          <Stack.Screen name="messages/[id]" />
          <Stack.Screen name="post/[id]" />
          <Stack.Screen
            name="post-comments"
            options={{
              presentation: 'transparentModal',
              animation: reduced ? 'none' : 'slide_from_bottom',
              contentStyle: { backgroundColor: 'transparent' },
            }}
          />
          <Stack.Screen name="post/image" options={{ presentation: 'fullScreenModal', ...fade }} />
          <Stack.Screen name="terms" />
          <Stack.Screen name="user/[id]" />
          <Stack.Screen
            name="profile/edit"
            options={{ presentation: 'modal', animation: reduced ? 'none' : 'slide_from_bottom' }}
          />
          <Stack.Screen name="settings" />
          <Stack.Screen name="saved" />
          <Stack.Screen name="privacy" />
          <Stack.Screen name="about" />
          <Stack.Screen name="help" />
        </Stack>
        <SocialNotice />
        <CopyNotice />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
