import { useEffect } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { AndroidImportance } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useSocialStore } from '../../store/useSocialStore';
import { request } from './client';
import { tokenStore } from './token';

const key = 'silm.installation.v1';
const projectId = Constants.easConfig?.projectId ?? process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
export class PushUnavailable extends Error {}
export async function registerForPush(prompt: boolean): Promise<void> {
  if (!projectId) throw new PushUnavailable('Push delivery needs an Expo project ID.');
  const session = await tokenStore.read();
  if (!session) return;
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Activity',
      importance: AndroidImportance.DEFAULT,
    });
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync('messages', {
      name: 'Messages',
      importance: AndroidImportance.HIGH,
      sound: 'default',
    });
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && prompt && permission.canAskAgain)
    permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted)
    throw new PushUnavailable('Allow notifications in device settings first.');
  const saved = await SecureStore.getItemAsync(key);
  const id = saved ?? randomUUID();
  if (!saved) await SecureStore.setItemAsync(key, id);
  const expo = await Notifications.getExpoPushTokenAsync({ projectId });
  if (session !== (await tokenStore.read())) return;
  await request('/me/devices', { method: 'PUT', body: { id, expo_token: expo.data } });
}

export function useDeviceNotifications() {
  const signedIn = useSocialStore((s) => s.isAuthenticated);
  useEffect(() => {
    if (!signedIn || !projectId) return;
    const sync = async () => {
      const { data } = await request<{ data: { pushNotifications: boolean } }>('/me/preferences');
      if (data.pushNotifications) await registerForPush(false);
    };
    const refresh = () => {
      void sync().catch(() => {
        /* Registration is retried on next session. */
      });
    };
    refresh();
    const changed = Notifications.addPushTokenListener(refresh);
    const opened = Notifications.addNotificationResponseReceivedListener((response) => {
      if (response.notification.request.content.data?.notification_id)
        router.push('/(tabs)/notifications');
    });
    return () => {
      changed.remove();
      opened.remove();
    };
  }, [signedIn]);
}
