import type { Store } from "@roku-ui/core";
import type { ShallowRef } from "vue";
import { getCurrentScope, onScopeDispose, shallowRef } from "vue";

/** A store of the core as a ref that follows it, for as long as the component that made it. Write to the store, not to the ref. */
export function useStore<T>(store: Pick<Store<T>, "get" | "subscribe">): Readonly<ShallowRef<T>> {
  const value = shallowRef(store.get()) as ShallowRef<T>;
  const stop = store.subscribe(() => {
    value.value = store.get();
  });
  if (getCurrentScope()) {
    onScopeDispose(stop);
  }
  return value;
}
