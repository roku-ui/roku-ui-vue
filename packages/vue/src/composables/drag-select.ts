import type { MaybeRefOrGetter } from "vue";
import { computed, onScopeDispose, ref, toValue, watch } from "vue";
import {
  dragControls,
  dragThreshold,
  edgeScroll,
  scrollerOf,
  swallowClick,
  viewOf,
} from "../utils/drag";

export interface DragSelectOptions {
  /** Selector of the things that can be selected inside the container: `.photo`. */
  items: string;
  /** Called as the box grows, with the items it touches and the whole box, in the coordinates of the window. The event carries `shiftKey` and `ctrlKey`, for adding to what is selected. */
  onSelect: (
    items: HTMLElement[],
    event: PointerEvent,
    area: { left: number; top: number; right: number; bottom: number },
  ) => void;
  /** Called when the drag begins, before the first `onSelect`: keep what is selected now, to add to it. */
  onStart?: (event: PointerEvent) => void;
  /** Called when the button is let go after a drag. */
  onEnd?: (event: PointerEvent) => void;
  /** Called when Esc gives the drag up, or the browser takes the pointer to scroll: put back what was selected before it. */
  onCancel?: () => void;
}

/**
 * Selects things by dragging a box over them, as on a desktop: photos in a
 * grid, files in a list. Give it the element that holds them and, inside that
 * element, draw `<div v-if="dragging" class="drag-select" :style="style" />`.
 * It starts with the main button of a mouse, not on a control, and never by
 * touch, where the same gesture scrolls. A drag is no click: the click that
 * would follow it is stopped. Near the top or bottom edge of what scrolls (the
 * container or a box around it) the drag scrolls it; Esc gives the drag up.
 * Selecting by dragging alone leaves out the keyboard: give each item a
 * checkbox or a click of its own as well. `<RTable>` and `<RTree>` do all of
 * this with `selectable`.
 */
export function useDragSelect(
  container: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: DragSelectOptions,
) {
  const dragging = ref(false);
  const box = ref({ left: 0, top: 0, right: 0, bottom: 0 });
  // The start is kept in the content of the container, so the box stays on it while it scrolls.
  let start: { x: number; y: number } | undefined;
  let last: PointerEvent | undefined;
  let scroller: Element | undefined;
  let frameId = 0;

  const style = computed(() => ({
    left: `${box.value.left}px`,
    top: `${box.value.top}px`,
    width: `${box.value.right - box.value.left}px`,
    height: `${box.value.bottom - box.value.top}px`,
  }));

  function update(event: PointerEvent): void {
    const el = toValue(container);
    if (!el || !start) {
      return;
    }
    const frame = el.getBoundingClientRect();
    const x = frame.left + start.x - el.scrollLeft;
    const y = frame.top + start.y - el.scrollTop;
    if (!dragging.value) {
      if (Math.hypot(event.clientX - x, event.clientY - y) < dragThreshold) {
        return;
      }
      dragging.value = true;
      scroller = scrollerOf(el);
      frameId = requestAnimationFrame((time) => scrollAtEdge(time, time));
      options.onStart?.(event);
    }
    const view = viewOf(scroller!);
    const area = {
      left: Math.min(x, event.clientX),
      top: Math.min(y, event.clientY),
      right: Math.max(x, event.clientX),
      bottom: Math.max(y, event.clientY),
    };
    // Drawn no further than the container shows; what is selected is what the whole box touches.
    box.value = {
      left: Math.max(area.left, frame.left),
      top: Math.max(area.top, frame.top, view.top),
      right: Math.min(area.right, frame.right),
      bottom: Math.min(area.bottom, frame.bottom, view.bottom),
    };
    const touched = [...el.querySelectorAll<HTMLElement>(options.items)].filter((item) => {
      const rect = item.getBoundingClientRect();
      return (
        rect.left < area.right &&
        rect.right > area.left &&
        rect.top < area.bottom &&
        rect.bottom > area.top
      );
    });
    options.onSelect(touched, event, area);
  }

  /** Scroll while the pointer rests at an edge the box has grown towards. The scroll itself updates the box. */
  function scrollAtEdge(time: number, before: number): void {
    const el = toValue(container);
    if (!dragging.value || !start || !last || !scroller || !el) {
      return;
    }
    const view = viewOf(scroller);
    const from = el.getBoundingClientRect().top + start.y - el.scrollTop;
    const by = edgeScroll(last.clientY, from, view.top, view.bottom, time - before);
    if (by !== 0) {
      scroller.scrollTop += by;
    }
    frameId = requestAnimationFrame((next) => scrollAtEdge(next, time));
  }

  function onKey(event: KeyboardEvent): void {
    if (event.key !== "Escape" || !dragging.value) {
      return;
    }
    // Only the drag: what is behind it (a dialog, a pane) stays open.
    event.preventDefault();
    event.stopPropagation();
    stop();
    // The button is still down.
    globalThis.addEventListener("pointerup", swallowClick, { once: true });
    options.onCancel?.();
  }

  function onMove(event: PointerEvent): void {
    last = event;
    update(event);
  }

  function onScroll(): void {
    if (dragging.value && last) {
      update(last);
    }
  }

  function listen(on: boolean): void {
    const method = on ? "addEventListener" : "removeEventListener";
    window[method]("pointermove", onMove as EventListener);
    window[method]("pointerup", stop as EventListener);
    window[method]("pointercancel", cancel as EventListener);
    window[method]("scroll", onScroll, true);
    window[method]("keydown", onKey as EventListener, true);
  }

  function stop(event?: PointerEvent): void {
    if (!start) {
      return;
    }
    start = undefined;
    last = undefined;
    scroller = undefined;
    cancelAnimationFrame(frameId);
    listen(false);
    if (dragging.value) {
      dragging.value = false;
      if (event) {
        swallowClick();
        options.onEnd?.(event);
      }
    }
  }

  /** The browser took the pointer: nobody let the button go. */
  function cancel(): void {
    const dragged = dragging.value;
    stop();
    if (dragged) {
      options.onCancel?.();
    }
  }

  function onDown(event: PointerEvent): void {
    const el = toValue(container);
    if (
      !el ||
      event.button !== 0 ||
      event.pointerType === "touch" ||
      (event.target as Element).closest?.(dragControls)
    ) {
      return;
    }
    const frame = el.getBoundingClientRect();
    // On the scrollbar of the container.
    if (event.clientX - frame.left > el.clientLeft + el.clientWidth && el.clientWidth > 0) {
      return;
    }
    // Dragging would select the text it crosses.
    event.preventDefault();
    start = {
      x: event.clientX - frame.left + el.scrollLeft,
      y: event.clientY - frame.top + el.scrollTop,
    };
    last = event;
    listen(true);
  }

  watch(
    () => toValue(container),
    (el, _before, onCleanup) => {
      if (!el) {
        return;
      }
      el.addEventListener("pointerdown", onDown);
      onCleanup(() => el.removeEventListener("pointerdown", onDown));
    },
    { immediate: true, flush: "post" },
  );
  onScopeDispose(() => stop());

  return {
    /** Whether a box is being dragged. */
    dragging,
    /** `left`, `top`, `width` and `height` of the box, for the `.drag-select`. */
    style,
  };
}
