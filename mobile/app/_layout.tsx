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
  const [firstPath] = useState(usePathname());
  const hydrated = useSyncExternalStore(
    useSocialStore.persist.onFinishHydration,
    useSocialStore.persist.hasHydrated,
    () => false,
  );
  useStartup(hydrated && firstPath !== '/', 0);
  useDeviceNotifications();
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
      if (appearance === 'system') delete root.dataset.silmTheme;
      else root.dataset.silmTheme = appearance;
    }
  }, [appearance]);
  const activeScheme = appearance === 'system' ? colorScheme : appearance;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={activeScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ navigationBarHidden: true, autoHideHomeIndicator: true }}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="stories/create" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="stories/[id]"
            options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
          />
          <Stack.Screen
            name="reels/[id]"
            options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
          />
          <Stack.Screen
            name="messages/index"
            options={{ headerShown: false, animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="messages/[id]"
            options={{ headerShown: false, animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="post/[id]"
            options={{ headerShown: false, animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="post/image"
            options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
          />
          <Stack.Screen
            name="terms"
            options={{ headerShown: false, animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="user/[id]"
            options={{ headerShown: false, animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="profile/edit"
            options={{ headerShown: false, presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="settings"
            options={{ headerShown: false, animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="saved"
            options={{ headerShown: false, animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="privacy"
            options={{ headerShown: false, animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="about"
            options={{ headerShown: false, animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="help"
            options={{ headerShown: false, animation: 'slide_from_right' }}
          />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
