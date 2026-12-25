import type { AppState } from 'react-native';

/** Waits until the app is on screen, or not at all if it already is. */
export function whenOnScreen(appState: Pick<typeof AppState, 'currentState' | 'addEventListener'>): Promise<void> {
  if (appState.currentState !== 'background') return Promise.resolve();
  return new Promise((resolve) => {
    const listener = appState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      listener.remove();
      resolve();
    });
  });
}
