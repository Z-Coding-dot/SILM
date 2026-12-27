import { activateAccount } from './session';
import { useEffect, useState } from 'react';
import { useSocialStore } from '../../store/useSocialStore';
import { restoreAccount } from './auth.api';
import { ApiError } from './client';

export function useStartup(hydrated: boolean, attempt: number) {
  const [state, setState] = useState<{ attempt: number; ready: boolean; error?: string }>({
    attempt: -1,
    ready: false,
  });
  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    restoreAccount(controller.signal)
      .then((account) => {
        if (controller.signal.aborted) return;
        const store = useSocialStore.getState();
        if (account) activateAccount(account);
        else if (!store.isGuest) store.signOut();
        setState({ attempt, ready: true });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({
            attempt,
            ready: false,
            error:
              error instanceof ApiError
                ? error.message
                : 'Unable to read your saved session. Try again.',
          });
      });
    return () => controller.abort();
  }, [hydrated, attempt]);
  return state.attempt === attempt ? state : { ready: false, error: undefined };
}
