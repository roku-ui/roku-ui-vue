import type { MaybeRefOrGetter, WatchSource } from "vue";
import { nextTick, toValue, watch } from "vue";

/**
 * Makes a text area as tall as its text, so it never scrolls inside itself
 * until a `max-height` of its own stops it: a note, a message being edited.
 * Give it the element, and the text as the second argument when the text can
 * change without typing (a `v-model` that is reset after sending). Give the
 * text area `rows="1"` to start at one line. <RComposer> already does this.
 */
export function useAutosize(
  element: MaybeRefOrGetter<HTMLTextAreaElement | null | undefined>,
  text?: WatchSource<unknown>,
) {
  function fit(): void {
    const el = toValue(element);
    if (!el) {
      return;
    }
    // From its own height, the text area would never shrink.
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }

  watch(
    () => toValue(element),
    (el, _before, onCleanup) => {
      if (!el) {
        return;
      }
      el.addEventListener("input", fit);
      onCleanup(() => el.removeEventListener("input", fit));
      fit();
    },
    { immediate: true, flush: "post" },
  );

  if (text) {
    watch(text, () => void nextTick(fit));
  }

  return {
    /** Measure again: after the width changed, or the text area was shown. */
    fit,
  };
}
