// What makes a layer modal, for <RDialog>, <RCommand> and the drawer of
// <RSidebar>: it counts among the open layers, the page under it stays put, and
// the focus goes into it, stays there and comes back.
import type { Ref } from "vue";
import type { FocusTrapOptions } from "../composables/focus";
import { stackLayer } from "@roku-ui/core";
import { watch } from "vue";
import { useFocusTrap } from "../composables/focus";
import { useLayer } from "../composables/layers";

let locks = 0;
let before: { x: string; y: string; gutter: string } | undefined;

// An app in a .shell does not scroll its document, and nothing changes there;
// a page that does would scroll under the scrim.
function lock(): void {
  if (locks++ > 0) {
    return;
  }
  const { style, clientWidth } = document.documentElement;
  before = {
    x: style.overflowX,
    y: style.overflowY,
    gutter: style.getPropertyValue("scrollbar-gutter"),
  };
  // The room of the scrollbar is kept, or the page would jump sideways.
  if (window.innerWidth > clientWidth) {
    style.setProperty("scrollbar-gutter", "stable");
  }
  style.overflowX = "hidden";
  style.overflowY = "hidden";
}

function unlock(): void {
  if (--locks > 0 || !before) {
    return;
  }
  const { style } = document.documentElement;
  style.overflowX = before.x;
  style.overflowY = before.y;
  style.setProperty("scrollbar-gutter", before.gutter);
  before = undefined;
}

/** Bind the returned `onKeydown` to the layer: it keeps Tab inside. */
export function useModal(
  open: Ref<boolean>,
  layer: Ref<HTMLElement | null | undefined>,
  options?: FocusTrapOptions,
) {
  useLayer(open);
  watch(
    open,
    (on, _before, onCleanup) => {
      if (on && typeof document !== "undefined") {
        lock();
        // It covers the page: no press meanwhile is meant for a layer under it.
        const leave = stackLayer(() => [document.body]);
        onCleanup(() => {
          unlock();
          leave();
        });
      }
    },
    { immediate: true },
  );
  return useFocusTrap(open, layer, options);
}
