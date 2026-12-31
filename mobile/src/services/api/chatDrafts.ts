import type { Message, Quote } from './chat';
import { createStore } from 'zustand/vanilla';
import type { ImagePickerAsset } from 'expo-image-picker';

// A send can finish after the route unmounts. Reopening the thread must share
// the same pending request, retry ID and text typed while that send is in flight.
function createDraft() {
  return createStore(() => ({
    text: '',
    delivered: undefined as Message | undefined,
    next: '',
    quote: undefined as Quote | undefined,
    nextQuote: undefined as Quote | undefined,
    queue: [] as { body: string; quote?: Quote }[],
    busy: false,
    photo: undefined as ImagePickerAsset | undefined,
    pending: { key: '', id: '', attachment: '' },
  }));
}
const drafts = new Map<string, ReturnType<typeof createDraft>>();
export function chatDraft(key: string) {
  let store = drafts.get(key);
  if (!store) {
    store = createDraft();
    drafts.set(key, store);
  }
  return store;
}
export function clearChatDrafts() {
  drafts.clear();
}
