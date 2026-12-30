// A value that says when it changes: how a framework follows what the
// controllers here hold. React reads one with useSyncExternalStore; the Vue and
// the Solid package mirror it in a ref or a signal.

export interface Store<T> {
  get: () => T;
  set: (value: T) => void;
  /** Calls `listener` after each change. Returns what stops it. */
  subscribe: (listener: () => void) => () => void;
}

export function createStore<T>(initial: T): Store<T> {
  let current = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set(value) {
      if (Object.is(value, current)) {
        return;
      }
      current = value;
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
