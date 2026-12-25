/** Which example photos are on the start screen, as places in the order. */
export type Rotation = {
  current: number;
  /** Waits, hidden, under the current photo. */
  next: number;
  nextLoaded: boolean;
  /** Fades out on top of the current photo. */
  leaving: number | null;
};
export type RotationEvent = { type: 'loaded' | 'failed'; photo: number } | { type: 'turn' } | { type: 'faded' };

export const START: Rotation = { current: 0, next: 1, nextLoaded: false, leaving: null };

/** A photo only gets its turn once it has loaded. Until then the current one stays, so there is never a blank print. */
export function rotate(state: Rotation, event: RotationEvent): Rotation {
  const { current, next, nextLoaded } = state;
  switch (event.type) {
    case 'loaded':
      return event.photo === next ? { ...state, nextLoaded: true } : state;
    case 'failed':
      if (event.photo === next) return { ...state, next: next + 1, nextLoaded: false };
      if (event.photo === current) return { current: next, next: next + 1, nextLoaded: false, leaving: null };
      return state;
    case 'turn':
      return nextLoaded ? { current: next, next: next + 1, nextLoaded: false, leaving: current } : state;
    case 'faded':
      return { ...state, leaving: null };
  }
}
