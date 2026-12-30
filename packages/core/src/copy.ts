import type { Store } from "./store";
import { createStore } from "./store";

export interface Copier {
  /** True for a moment after a copy went through. */
  copied: Store<boolean>;
  /** Copy the text. Resolves to false when the browser refused. */
  copy: (text: string) => Promise<boolean>;
  /** Forget the moment that is running, for one that only goes out of sight too: nothing would end it. */
  destroy: () => void;
}

/** Copies text to the clipboard and says so for `duration` milliseconds. */
export function createCopier(duration = 1500): Copier {
  const copied = createStore(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    copied,
    async copy(text) {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        return false;
      }
      copied.set(true);
      clearTimeout(timer);
      timer = setTimeout(copied.set, duration, false);
      return true;
    },
    destroy() {
      clearTimeout(timer);
      copied.set(false);
    },
  };
}
