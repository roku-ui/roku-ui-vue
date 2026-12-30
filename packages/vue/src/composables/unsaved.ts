import type { MaybeRefOrGetter } from "vue";
import type { ConfirmOptions } from "./confirm";
import { toValue, watch } from "vue";
import { useConfirm } from "./confirm";

/**
 * Asks before edits are lost. While `dirty` is true the browser asks before the
 * tab is closed or reloaded, in its own words; for a way out inside the app,
 * `leave()` asks the question given here and says whether to go. With
 * vue-router: `onBeforeRouteLeave(leave)`. The same goes for the button that
 * closes the editor. Needs the <RConfirmHost /> of the app.
 */
export function useUnsavedGuard(
  dirty: MaybeRefOrGetter<boolean>,
  question: MaybeRefOrGetter<ConfirmOptions>,
) {
  // Only while there is something to lose: a page that listens is not kept for the back button.
  watch(
    () => toValue(dirty),
    (on, _before, onCleanup) => {
      if (on && globalThis.window !== undefined) {
        const hold = (event: Event): void => event.preventDefault();
        window.addEventListener("beforeunload", hold);
        onCleanup(() => window.removeEventListener("beforeunload", hold));
      }
    },
    { immediate: true, flush: "sync" },
  );

  return {
    /** Resolves true when there is nothing to lose, or the user lets it go. */
    leave: (): Promise<boolean> =>
      toValue(dirty)
        ? useConfirm().confirm({ danger: true, ...toValue(question) })
        : Promise.resolve(true),
  };
}
