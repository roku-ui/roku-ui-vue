import type { LayerPosition } from "@roku-ui/core";
import type { MaybeRefOrGetter, Ref } from "vue";
import { followAnchor, placeLayer, samePlace, unplaced } from "@roku-ui/core";
import { ref, toValue, watch } from "vue";

export interface AnchoredOptions {
  /** Which edge of the anchor the layer lines up with. Defaults to `start`. */
  align?: MaybeRefOrGetter<"start" | "end">;
  /** Pixels between the anchor and the layer. Defaults to 4. */
  gap?: number;
}

/**
 * Places a floating layer against the element that opened it: under it, or
 * over it when there is more room there, kept inside the window, and at least
 * as wide as the anchor. The layer must be `position: fixed` (the `.floating`
 * class) and should be teleported to <body>, so no scrolling box can clip it.
 * It follows the anchor while the page scrolls, and when either changes size.
 *
 * Bind the returned `style` to the layer. <RSelect> and <RPopover> already do
 * this; use it for a layer of your own (a date picker, a colour picker).
 */
export function useAnchored(
  open: Ref<boolean>,
  anchor: Ref<HTMLElement | null | undefined>,
  layer: Ref<HTMLElement | null | undefined>,
  options: AnchoredOptions = {},
) {
  const style = ref<LayerPosition>(unplaced);

  function place(): void {
    if (anchor.value && layer.value) {
      const next = placeLayer(anchor.value, layer.value, {
        align: toValue(options.align),
        gap: options.gap,
      });
      // Another object would draw the whole component again.
      if (!samePlace(next, style.value)) {
        style.value = next;
      }
    }
  }

  // Once the layer is drawn, and again if either element is replaced.
  watch(
    () => (open.value ? [anchor.value, layer.value] : []),
    ([from, to], _before, onCleanup) => {
      if (from && to) {
        onCleanup(followAnchor(from, to, place));
      }
    },
    { flush: "post", immediate: true },
  );

  return {
    /** Recompute the position, after the anchor moved in some other way. */
    place,
    /** `left`, `top` and `min-width` for the layer. */
    style,
  };
}
