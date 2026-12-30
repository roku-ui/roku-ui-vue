import type { Ref } from "vue";
import { countLayer, listenOutside, openLayers } from "@roku-ui/core";
import { onScopeDispose, watch } from "vue";
import { useStore } from "../utils/store";

const count = useStore(openLayers);

/**
 * Whether a dialog, menu, select or popover is open anywhere. A page-level
 * keyboard shortcut checks this first and stays out of the way:
 * `if (hasOpenLayer()) return`.
 */
export function hasOpenLayer(): boolean {
  return count.value > 0;
}

/**
 * Counts a layer of your own among the open ones while `open` is true, so
 * `hasOpenLayer()` knows about it. The library's own layers already do this.
 */
export function useLayer(open: Ref<boolean>): void {
  let stop: (() => void) | undefined;
  function set(on: boolean): void {
    stop?.();
    stop = on ? countLayer() : undefined;
  }
  watch(open, set, { immediate: true });
  onScopeDispose(() => set(false));
}

/**
 * Calls `onOutside` for a pointer press that lands outside every element
 * `inside` returns, while `open` is true. How a select, a popover or a menu
 * closes when the page is clicked. A press in a layer opened later (the list of
 * a select in a popover) is not outside.
 */
export function useOutsidePress(
  open: Ref<boolean>,
  inside: () => Array<HTMLElement | null | undefined>,
  onOutside: () => void,
): void {
  let stop: (() => void) | undefined;
  function listen(on: boolean): void {
    stop?.();
    stop = on && typeof document !== "undefined" ? listenOutside(inside, onOutside) : undefined;
  }
  watch(open, listen, { immediate: true });
  onScopeDispose(() => listen(false));
}
