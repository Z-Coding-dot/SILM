// Web changes the account preference. Device registration runs only in the native build.
export class PushUnavailable extends Error {}
export async function registerForPush(_prompt: boolean): Promise<void> {}
export function useDeviceNotifications() {}
