// What a drag with the pointer needs, shared by useDragSelect and useSortable:
// the box that scrolls what is dragged over, scrolling it while the pointer
// rests at its edge, and stopping the click that would follow the drag.

/** Pixels the pointer moves before a press becomes a drag. */
export const dragThreshold = 4;

/** This near the edge of what scrolls, the pointer scrolls it. */
const edge = 32;
/** Pixels a second for each pixel the pointer is into the edge, and how many of those count. */
const pace = 16;
const reach = 64;

/** Where a press means something else. */
export const dragControls =
  'a, button, input, select, textarea, label, [contenteditable], [draggable="true"]';

function swallow(event: MouseEvent): void {
  event.preventDefault();
  event.stopPropagation();
}

/** Stop the click that follows a drag. Let go where no click follows, the next real one must get through. */
export function swallowClick(): void {
  globalThis.addEventListener("click", swallow, { capture: true, once: true });
  setTimeout(() => globalThis.removeEventListener("click", swallow, true));
}

/** What scrolls the items: the element, a box around it, or the page. */
export function scrollerOf(element: HTMLElement, axis: "x" | "y" = "y"): Element {
  for (let el: HTMLElement | null = element; el && el !== document.body; el = el.parentElement) {
    const scrolls =
      axis === "y" ? el.scrollHeight > el.clientHeight : el.scrollWidth > el.clientWidth;
    const style = getComputedStyle(el);
    if (scrolls && /auto|scroll/.test(axis === "y" ? style.overflowY : style.overflowX)) {
      return el;
    }
  }
  return document.scrollingElement ?? document.documentElement;
}

/** The part of the window it shows its content in. */
export function viewOf(scroller: Element): {
  top: number;
  bottom: number;
  left: number;
  right: number;
} {
  return scroller === (document.scrollingElement ?? document.documentElement)
    ? { top: 0, bottom: window.innerHeight, left: 0, right: window.innerWidth }
    : scroller.getBoundingClientRect();
}

/**
 * How far to scroll in this frame, with the pointer at `at` and the drag having
 * begun at `from` (both on the axis): only towards an edge the drag has moved
 * to, faster the further into it. `elapsed` is the time since the last frame.
 */
export function edgeScroll(
  at: number,
  from: number,
  start: number,
  end: number,
  elapsed: number,
): number {
  const after = at > from ? at - (end - edge) : 0;
  const before = at < from ? start + edge - at : 0;
  const by = Math.min(Math.max(after, 0), reach) - Math.min(Math.max(before, 0), reach);
  if (by === 0) {
    return 0;
  }
  // At least a pixel: a fraction of one would be dropped, and never add up.
  const step = (by * pace * Math.min(elapsed, 50)) / 1000;
  return Math.sign(step) * Math.max(Math.abs(step), 1);
}
