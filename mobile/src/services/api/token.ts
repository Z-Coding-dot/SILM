import { clearChatDrafts } from './chatDrafts';
import { invalidateScreens } from './screenCache';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const key = 'silm.session.v1';
// Share concurrent SecureStore reads during navigation and socket setup.
let session = 0;
export const sessionVersion = () => session;
let reading: Promise<string | null> | undefined;
export const tokenStore = {
  async read() {
    if (Platform.OS === 'web') return window.sessionStorage.getItem(key);
    if (!reading) {
      const read = SecureStore.getItemAsync(key).finally(() => {
        if (reading === read) reading = undefined;
      });
      reading = read;
    }
    return reading;
  },
  async write(token: string) {
    reading = undefined;
    session++;
    clearChatDrafts();
    invalidateScreens();
    if (Platform.OS === 'web') return window.sessionStorage.setItem(key, token);
    return SecureStore.setItemAsync(key, token, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },
  async clear() {
    reading = undefined;
    session++;
    clearChatDrafts();
    invalidateScreens();
    if (Platform.OS === 'web') return window.sessionStorage.removeItem(key);
    return SecureStore.deleteItemAsync(key);
  },
};
