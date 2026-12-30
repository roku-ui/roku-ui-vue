import type { MaybeRefOrGetter } from "vue";
import { nextTick, onScopeDispose, ref, toValue, watch } from "vue";
import {
  dragControls,
  dragThreshold,
  edgeScroll,
  scrollerOf,
  swallowClick,
  viewOf,
} from "../utils/drag";

export interface SortableOptions {
  /** Selector of the things that are put in order, inside the container: `.list-row`. */
  items: string;
  /** Selector of the grip inside an item that drags it: `.sort-handle`. Without one the whole item drags, with a mouse only, since on a touch screen the same gesture scrolls. */
  handle?: string;
  /** Down a column (`y`, the default), along a row (`x`), or in rows that wrap (`grid`): tiles, thumbnails, the cards of a board. */
  axis?: "x" | "y" | "grid";
  /** No item can be moved now: while a search narrows the list, whose order is then not the list's. */
  disabled?: MaybeRefOrGetter<boolean>;
  /** The item at `from` was put at `to`, both counted in the order before the move. Move it in the array the items are drawn from. */
  onMove: (from: number, to: number) => void;
}

interface Point {
  x: number;
  y: number;
}

const centreOf = (rect: DOMRect): Point => ({
  x: rect.left + rect.width / 2,
  y: rect.top + rect.height / 2,
});
const translate = ({ x, y }: Point): string =>
  x === 0 && y === 0 ? "" : `translate3d(${x}px, ${y}px, 0)`;

const pointOf = (event: { clientX: number; clientY: number }): Point => ({
  x: event.clientX,
  y: event.clientY,
});
const scrollOf = (scroller: Element): Point => ({ x: scroller.scrollLeft, y: scroller.scrollTop });

/** Where a grid puts it: in the place whose middle is nearest its own. */
function landingInGrid(rects: DOMRect[], from: number, by: Point): number {
  const centre = centreOf(rects[from]!);
  const x = centre.x + by.x;
  const y = centre.y + by.y;
  let to = from;
  let best = Infinity;
  for (const [i, rect] of rects.entries()) {
    const distance = (rect.left + rect.width / 2 - x) ** 2 + (rect.top + rect.height / 2 - y) ** 2;
    if (distance < best) {
      best = distance;
      to = i;
    }
  }
  return to;
}

/** What a drag holds while it lasts. */
interface Drag {
  item: HTMLElement;
  items: HTMLElement[];
  /** The items as they were when the press began, in the coordinates of the window then. */
  rects: DOMRect[];
  from: number;
  to: number;
  /** How each other item is moved out of the way now: only a change is written. */
  shifts: string[];
  /** Where the press began, and where the scroller stood then. */
  pointer: Point;
  scroll: Point;
  scroller: Element;
  last: PointerEvent;
  moved: boolean;
}

/**
 * Puts things in order by dragging them: the tracks of a playlist, the steps
 * of a routine, the columns of a board. Each item moves out of the way of the
 * one dragged, and the order changes only when it is let go: `onMove` says
 * from where to where, and the app moves it in its array. Near the edge of
 * what scrolls the drag scrolls it; Esc puts the item back. From the keyboard,
 * Alt with an arrow key moves the focused item (or its grip) by one; in a
 * grid, Up and Down move it by a row. Give each
 * item a grip, a `<button class="sort-handle">` with a `label`, so that a
 * finger and the keyboard can move it; `items` must be the elements the app
 * draws in that order, with a `key` each.
 */
export function useSortable(
  container: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: SortableOptions,
) {
  const dragging = ref(false);
  const axis = options.axis ?? "y";
  let drag: Drag | undefined;
  let frameId = 0;

  // A grid wraps down the page, and scrolls down it.
  const line = axis === "x" ? "x" : "y";
  const start = (rect: DOMRect): number => (line === "y" ? rect.top : rect.left);
  const length = (rect: DOMRect): number => (line === "y" ? rect.height : rect.width);
  /** Only the way the items run, in a list; both ways, in a grid. */
  const along = (by: Point): Point =>
    axis === "grid" ? by : line === "y" ? { x: 0, y: by.y } : { x: by.x, y: 0 };

  function itemsOf(el: HTMLElement): HTMLElement[] {
    return [...el.querySelectorAll<HTMLElement>(options.items)];
  }

  /** How far the dragged item has gone, scrolling included. */
  function offset(current: Drag): Point {
    const now = scrollOf(current.scroller);
    return along({
      x: current.last.clientX - current.pointer.x + now.x - current.scroll.x,
      y: current.last.clientY - current.pointer.y + now.y - current.scroll.y,
    });
  }

  /** Where a list puts the dragged item: past the middle of each item it crosses. */
  function landingInList(rects: DOMRect[], from: number, by: Point): number {
    const centre = start(rects[from]!) + length(rects[from]!) / 2 + by[line];
    let to = from;
    for (let i = from + 1; i < rects.length; i++) {
      if (centre > start(rects[i]!) + length(rects[i]!) / 2) {
        to = i;
      }
    }
    for (let i = from - 1; i >= 0; i--) {
      if (centre < start(rects[i]!) + length(rects[i]!) / 2) {
        to = i;
      }
    }
    return to;
  }

  /** How the item at `i` moves out of the way of one taken from `from` to `to`. */
  function shiftOf(rects: DOMRect[], from: number, to: number, i: number): Point {
    const step = i > from && i <= to ? -1 : i < from && i >= to ? 1 : 0;
    if (step === 0) {
      return { x: 0, y: 0 };
    }
    if (axis === "grid") {
      // Into the place of its neighbour, which may be on the row before or after.
      const into = rects[i + step]!;
      return { x: into.left - rects[i]!.left, y: into.top - rects[i]!.top };
    }
    // In a list, by the room the dragged item takes: its length and the gap after it.
    const neighbour = rects[from + 1] ?? rects[from - 1];
    const gap = neighbour
      ? Math.abs(start(neighbour) - start(rects[from]!)) -
        (start(neighbour) > start(rects[from]!) ? length(rects[from]!) : length(neighbour))
      : 0;
    const room = (length(rects[from]!) + Math.max(gap, 0)) * step;
    return line === "y" ? { x: 0, y: room } : { x: room, y: 0 };
  }

  /** Where the item would land, and the others out of its way. */
  function layout(current: Drag): void {
    const { rects, from, items, item } = current;
    const by = offset(current);
    item.style.transform = translate(by);
    const to = axis === "grid" ? landingInGrid(rects, from, by) : landingInList(rects, from, by);
    // The others stand where they stood until the landing moves.
    if (to === current.to) {
      return;
    }
    current.to = to;
    for (const [i, other] of items.entries()) {
      if (other === item) {
        continue;
      }
      const shift = translate(shiftOf(rects, from, to, i));
      if (current.shifts[i] !== shift) {
        current.shifts[i] = shift;
        other.style.transform = shift;
      }
    }
  }

  function scrollAtEdge(time: number, before: number): void {
    if (!drag?.moved) {
      return;
    }
    const view = viewOf(drag.scroller);
    const by =
      line === "y"
        ? edgeScroll(drag.last.clientY, drag.pointer.y, view.top, view.bottom, time - before)
        : edgeScroll(drag.last.clientX, drag.pointer.x, view.left, view.right, time - before);
    if (by !== 0) {
      drag.scroller[line === "y" ? "scrollTop" : "scrollLeft"] += by;
    }
    frameId = requestAnimationFrame((next) => scrollAtEdge(next, time));
  }

  /** From the pointer that drags, not another finger. */
  const drags = (event: PointerEvent): boolean => event.pointerId === drag?.last.pointerId;

  function onMovePointer(event: PointerEvent): void {
    if (!drag || !drags(event)) {
      return;
    }
    drag.last = event;
    if (!drag.moved) {
      const moved = along({ x: event.clientX - drag.pointer.x, y: event.clientY - drag.pointer.y });
      if (Math.hypot(moved.x, moved.y) < dragThreshold) {
        return;
      }
      drag.moved = true;
      dragging.value = true;
      drag.item.classList.add("is-dragging");
      for (const other of drag.items) {
        if (other !== drag.item) {
          other.style.transition = "transform var(--duration-base) var(--ease)";
        }
      }
      frameId = requestAnimationFrame((time) => scrollAtEdge(time, time));
    }
    layout(drag);
  }

  function onScroll(): void {
    if (drag?.moved) {
      layout(drag);
    }
  }

  function onKeyWhileDragging(event: KeyboardEvent): void {
    if (event.key === "Escape" && drag?.moved) {
      // Only the drag: what is behind it (a dialog, a pane) stays open.
      event.preventDefault();
      event.stopPropagation();
      // The button is still down.
      globalThis.addEventListener("pointerup", swallowClick, { once: true });
      stop();
    }
  }

  function listen(on: boolean): void {
    const method = on ? "addEventListener" : "removeEventListener";
    window[method]("pointermove", onMovePointer as EventListener);
    window[method]("pointerup", onUp as EventListener);
    window[method]("pointercancel", onCancel as EventListener);
    window[method]("scroll", onScroll, true);
    window[method]("keydown", onKeyWhileDragging as EventListener, true);
  }

  /** Put every item back as it was drawn. */
  function stop(): void {
    if (!drag) {
      return;
    }
    cancelAnimationFrame(frameId);
    listen(false);
    for (const other of drag.items) {
      other.style.transform = "";
      other.style.transition = "";
    }
    drag.item.classList.remove("is-dragging");
    drag = undefined;
    dragging.value = false;
  }

  function onCancel(event: PointerEvent): void {
    if (drags(event)) {
      stop();
    }
  }

  /** The items still stand where the drag counted them. Ones added after them change no place. */
  function same(items: HTMLElement[]): boolean {
    const el = toValue(container);
    const now = el ? itemsOf(el) : [];
    return items.every((item, i) => item === now[i]);
  }

  function onUp(event: PointerEvent): void {
    const ended = drag;
    if (!ended || !drags(event)) {
      return;
    }
    stop();
    if (ended.moved) {
      swallowClick();
      if (ended.to !== ended.from && !toValue(options.disabled) && same(ended.items)) {
        options.onMove(ended.from, ended.to);
      }
    }
  }

  function onDown(event: PointerEvent): void {
    const el = toValue(container);
    const target = event.target as Element;
    if (!el || drag || event.button !== 0 || toValue(options.disabled)) {
      return;
    }
    const item = target.closest?.<HTMLElement>(options.items);
    if (!item || !el.contains(item)) {
      return;
    }
    // A control in the item has a press of its own; the item itself may be a link.
    const control = target.closest(dragControls);
    if (
      options.handle
        ? !target.closest(options.handle)
        : event.pointerType === "touch" || (control && control !== item && item.contains(control))
    ) {
      return;
    }
    const items = itemsOf(el);
    const from = items.indexOf(item);
    if (from === -1) {
      return;
    }
    // Dragging would select the text it crosses. That also keeps the focus where it was: give it to the grip, so the keys go on from there.
    event.preventDefault();
    const focusable = target.closest<HTMLElement>("button, a[href], [tabindex]");
    if (focusable && item.contains(focusable)) {
      focusable.focus({ preventScroll: true });
    }
    const scroller = scrollerOf(el, line);
    drag = {
      item,
      items,
      rects: items.map((other) => other.getBoundingClientRect()),
      from,
      to: from,
      shifts: items.map(() => ""),
      pointer: pointOf(event),
      scroll: scrollOf(scroller),
      scroller,
      last: event,
      moved: false,
    };
    listen(true);
  }

  /** How many items a row of the grid holds: those level with the first. */
  function columnsOf(items: HTMLElement[]): number {
    const top = items[0]?.getBoundingClientRect().top;
    const count = items.findIndex((item) => Math.abs(item.getBoundingClientRect().top - top!) > 1);
    return count === -1 ? items.length : Math.max(count, 1);
  }

  /** How far an arrow key moves an item: none where it does not move one. */
  function stepOf(key: string, items: HTMLElement[]): number | undefined {
    const across = { ArrowLeft: -1, ArrowRight: 1 }[key];
    const down = { ArrowUp: -1, ArrowDown: 1 }[key];
    if (axis === "grid") {
      return across ?? (down === undefined ? undefined : down * columnsOf(items));
    }
    return axis === "y" ? down : across;
  }

  /** Alt with an arrow moves the focused item by one, and keeps the focus on it. */
  function onKeydown(event: KeyboardEvent): void {
    const el = toValue(container);
    if (
      !el ||
      !event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !event.key.startsWith("Arrow") ||
      toValue(options.disabled)
    ) {
      return;
    }
    const target = event.target as HTMLElement;
    const item = target.closest<HTMLElement>(options.items);
    if (!item || (options.handle ? !target.closest(options.handle) : target !== item)) {
      return;
    }
    const items = itemsOf(el);
    const from = items.indexOf(item);
    const step = stepOf(event.key, items);
    const to = from + (step ?? 0);
    if (step === undefined || from === -1 || to < 0 || to >= items.length) {
      return;
    }
    event.preventDefault();
    // The item is moved in the page, which takes the focus away from it.
    const handles = options.handle ? [...item.querySelectorAll<HTMLElement>(options.handle)] : [];
    const which = handles.findIndex((handle) => handle.contains(target));
    options.onMove(from, to);
    void nextTick(() => {
      const moved = itemsOf(el)[to];
      const again =
        which === -1 ? moved : moved?.querySelectorAll<HTMLElement>(options.handle!)[which];
      again?.focus();
      again?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    });
  }

  watch(
    () => toValue(container),
    (el, _before, onCleanup) => {
      if (!el) {
        return;
      }
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("keydown", onKeydown);
      onCleanup(() => {
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("keydown", onKeydown);
      });
    },
    { immediate: true, flush: "post" },
  );
  onScopeDispose(stop);

  return {
    /** Whether an item is being dragged. */
    dragging,
  };
}
