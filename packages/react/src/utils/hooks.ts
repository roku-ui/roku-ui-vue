// What ties the controllers of the core to React.
import type { Presence, PresenceItem, Store } from "@roku-ui/core";
import type { Ref, RefCallback, RefObject } from "react";
import { createPresence } from "@roku-ui/core";
import {
  useCallback,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

/** What a store holds, followed. */
export function useStore<T>(store: Pick<Store<T>, "get" | "subscribe">): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

/** Made once for a component: a controller. */
export function useOnce<T>(make: () => T): T {
  return useState(make)[0];
}

/**
 * The value of the last render that was drawn, for a controller that reads the
 * props at an event. Call it before the effects that make a controller read them.
 */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/**
 * A function that runs another once what was set at the same time is drawn. It
 * renders the component itself for that, so it runs also when the parent was
 * told of a value and changed nothing.
 */
export function useAfterRender(): (then: () => void) => void {
  const waiting = useRef<Array<() => void>>([]);
  const [, render] = useReducer((count: number) => count + 1, 0);
  useLayoutEffect(() => {
    for (const then of waiting.current.splice(0)) {
      then();
    }
  });
  return useCallback(
    (then) => {
      waiting.current.push(then);
      render();
    },
    [render],
  );
}

/**
 * Keeps what is taken from `items` drawn until it has left. Draw what `shown`
 * lists, and give each element to `attach`. `name` and `keyOf` are read once.
 */
export function usePresence<T>(
  name: string,
  items: readonly T[],
  keyOf: (item: T) => number | string,
): { shown: readonly PresenceItem<T>[]; attach: Presence<T>["attach"] } {
  const presence = useOnce(() => createPresence(name, keyOf));
  const shown = useStore(presence.items);
  useLayoutEffect(() => presence.sync(items), [presence, items]);
  useLayoutEffect(() => presence.rendered(), [presence, shown]);
  useLayoutEffect(() => presence.destroy, [presence]);
  return { shown, attach: presence.attach };
}

/** Fills a ref. Returns what empties it. */
function fill<T>(ref: Ref<T> | undefined, el: T): () => void {
  if (typeof ref === "function") {
    const cleanup = ref(el);
    return typeof cleanup === "function" ? cleanup : () => void ref(null);
  }
  if (ref) {
    ref.current = el;
  }
  return () => {
    if (ref) {
      ref.current = null;
    }
  };
}

/** One ref that fills two: the one an app gives, and the component's own. */
export function useMergedRef<T>(
  first: Ref<T> | undefined,
  second: Ref<T> | undefined,
): RefCallback<T> {
  return useCallback(
    (el: T) => {
      const cleanups = [fill(first, el), fill(second, el)];
      return () => {
        for (const cleanup of cleanups) {
          cleanup();
        }
      };
    },
    [first, second],
  );
}
