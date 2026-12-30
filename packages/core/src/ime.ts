// Whether a key press belongs to an input method (typing Chinese, Japanese,
// Korean) rather than to the app. `event.isComposing` alone is not enough: in
// WebKit the Enter that commits a word arrives after the composition ended,
// with it already false. So a key that follows the end closely still counts.

const commitGrace = 100;

export interface CompositionGuard {
  start: () => void;
  end: (event: { timeStamp: number }) => void;
  composing: (
    event: Pick<KeyboardEvent, "keyCode" | "timeStamp"> & { isComposing?: boolean },
  ) => boolean;
}

export function createCompositionGuard(): CompositionGuard {
  let open = false;
  let endedAt: number | undefined;
  return {
    start() {
      open = true;
      endedAt = undefined;
    },
    end(event) {
      open = false;
      endedAt = event.timeStamp;
    },
    composing(event) {
      if (event.isComposing || event.keyCode === 229 || open) {
        return true;
      }
      return endedAt !== undefined && event.timeStamp - endedAt <= commitGrace;
    },
  };
}
