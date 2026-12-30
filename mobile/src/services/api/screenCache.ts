// Bounded session memory only. Private responses never go to device storage.
type Entry = { value: unknown; expires: number };
const entries = new Map<string, Entry>();
let revision = 0;
export const screenRevision = () => revision;
export function invalidateScreens() {
  entries.clear();
  revision++;
}

export function forgetScreen(key: string) {
  entries.delete(key);
}
export function invalidateChange(path: string) {
  // A read receipt, chat send or archive only changes the inbox. The thread
  // receives its own updates directly. Keep unrelated screens and drafts intact.
  const chat = path.startsWith('/conversations/') || path.endsWith('/replies');
  const notifications = path.startsWith('/notifications');
  if (
    /^\/stories\/[^/]+\/view$/.test(path) ||
    path === '/media' ||
    path.startsWith('/media/') ||
    path === '/me/devices'
  )
    return;
  if (/\/(block|unblock|follow)$/.test(path) || path === '/me') {
    invalidateScreens();
    return;
  }
  for (const key of entries.keys()) {
    const route = key.replace(/^(account|guest):(item|list):/, '');
    if (chat) {
      if (/^\/conversations(\?|$|\/unread)/.test(route)) entries.delete(key);
      continue;
    }
    if (notifications) {
      if (route.startsWith('/notifications')) entries.delete(key);
      continue;
    }
    if (route.startsWith('/conversations') || key.startsWith('chat:')) continue;
    if (path.startsWith('/stories') && !route.startsWith('/stories')) continue;
    if (path.startsWith('/me/preferences') && route !== '/me/preferences') continue;
    if (
      /^\/(posts|comments|reels|reel-comments)(\/|$)/.test(path) &&
      !/^\/(feed|search|posts|reels|me\/|users\/)/.test(route) &&
      !key.startsWith('profile:')
    )
      continue;
    entries.delete(key);
  }
}
export function readScreen<T>(key: string, allowStale = false): T | undefined {
  const entry = entries.get(key);
  if (!entry || (!allowStale && entry.expires <= Date.now())) return;
  entries.delete(key);
  entries.set(key, entry);
  return entry.value as T;
}
export function saveScreen<T>(key: string, value: T, started: number) {
  if (started !== revision) return;
  entries.delete(key);
  if (entries.size >= 80) entries.delete(entries.keys().next().value!);
  entries.set(key, { value, expires: Date.now() + 5 * 60_000 });
}
// Keep pagination and live changes without extending the freshness window or
// overwriting a newer snapshot written by another instance of the same screen.
export function updateScreen<T>(key: string, previous: T, value: T) {
  const entry = entries.get(key);
  if (!entry || entry.value !== previous) return false;
  entry.value = value;
  return true;
}
