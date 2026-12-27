import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const key = 'silm.session.v1';
export const tokenStore = {
  async read() {
    if (Platform.OS === 'web') return window.sessionStorage.getItem(key);
    return SecureStore.getItemAsync(key);
  },
  async write(token: string) {
    if (Platform.OS === 'web') return window.sessionStorage.setItem(key, token);
    return SecureStore.setItemAsync(key, token, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },
  async clear() {
    if (Platform.OS === 'web') return window.sessionStorage.removeItem(key);
    return SecureStore.deleteItemAsync(key);
  },
};
