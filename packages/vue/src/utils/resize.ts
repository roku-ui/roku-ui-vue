import { watch } from "vue";

/** Calls `onResize` when one of the elements changes size, for as long as `elements` returns it. */
export function useResize(
  elements: () => Array<HTMLElement | null | undefined>,
  onResize: () => void,
): void {
  watch(
    elements,
    (all, _before, onCleanup) => {
      if (typeof ResizeObserver === "undefined" || !all.some(Boolean)) {
        return;
      }
      const observer = new ResizeObserver(onResize);
      for (const el of all) {
        if (el) {
          observer.observe(el);
        }
      }
      onCleanup(() => observer.disconnect());
    },
    { flush: "post", immediate: true },
  );
}
