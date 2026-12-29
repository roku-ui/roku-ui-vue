// What ties the controllers of the core to Solid.
import type { Presence, PresenceItem, Store } from "@roku-ui/core";
import type { Accessor } from "solid-js";
import { createPresence as createCorePresence } from "@roku-ui/core";
import { isDev } from "@solidjs/web";
import { createEffect, createSignal, flush, onCleanup, onSettled } from "solid-js";

/** What a store holds, as a signal that follows it. */
export function fromStore<T>(store: Pick<Store<T>, "get" | "subscribe">): Accessor<T> {
  const [value, setValue] = createSignal<{ held: T }>({ held: store.get() }, { ownedWrite: true });
  onCleanup(store.subscribe(() => setValue({ held: store.get() })));
  return () => value().held;
}

/** Runs `then` once what was set just now is drawn: a signal reads as before until then. */
export function afterRender(then: () => void): void {
  queueMicrotask(() => {
    flush();
    then();
  });
}

/**
 * Keeps what is taken from `items` drawn until it has left. Draw what `shown`
 * lists, and give each element to `attach`.
 */
export function createPresence<T>(
  name: string,
  items: Accessor<readonly T[]>,
  keyOf: (item: T) => number | string,
): { shown: Accessor<readonly PresenceItem<T>[]>; attach: Presence<T>["attach"] } {
  const presence = createCorePresence(name, keyOf);
  const shown = fromStore(presence.items);
  createEffect(items, (next) => presence.sync(next));
  createEffect(shown, () => presence.rendered());
  onCleanup(presence.destroy);
  return { shown, attach: presence.attach };
}

/** Says once, in development, what is wrong with the props. */
export function createProblemWarnings(find: () => string[]): void {
  if (isDev) {
    onSettled(() => {
      for (const problem of find()) {
        console.warn(problem);
      }
    });
  }
}
