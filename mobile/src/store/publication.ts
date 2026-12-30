import { create } from 'zustand';

type Notice =
  | { action: 'open'; kind: 'post' | 'reel'; id: string }
  | { action: 'edit'; kind: 'post' | 'reel' }
  | { action: 'activity'; message: string };

export const usePublication = create<{
  reelUpload: { label: string; percent: number | null } | null;
  notice: Notice | null;
  version: number;
}>(() => ({
  notice: null,
  version: 0,
  reelUpload: null,
}));
export function dismissNotice() {
  usePublication.setState({ notice: null });
}
export function published(kind: 'post' | 'reel', id: string) {
  usePublication.setState((state) => ({
    version: state.version + 1,
    notice: { action: 'open', kind, id },
  }));
}
