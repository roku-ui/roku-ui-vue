// What a floating layer (a list, a popover, a menu) needs while it is open: to
// be counted among the open ones, to hear a press outside it, and to stand
// against the element that opened it.
import type { Store } from "./store";
import { createStore } from "./store";

type MaybeElement = HTMLElement | null | undefined;

const count = createStore(0);

/** How many layers are open on the page. */
export const openLayers: Pick<Store<number>, "get" | "subscribe"> = count;

/** Counts a layer among the open ones. Returns what takes it off again, once. */
export function countLayer(): () => void {
  let counted = true;
  count.set(count.get() + 1);
  return () => {
    if (counted) {
      counted = false;
      count.set(count.get() - 1);
    }
  };
}

/** The elements of each layer that is open, in the order they opened. */
const stack = new Set<() => MaybeElement[]>();

/** Puts a layer over those open now: a press in it is not outside of them. Returns what takes it off. */
export function stackLayer(inside: () => MaybeElement[]): () => void {
  // Its own function, for a caller that gives the same one twice.
  const entry = (): MaybeElement[] => inside();
  stack.add(entry);
  return () => void stack.delete(entry);
}

/** Calls `onOutside` for a press outside every element `inside` returns, and outside the layers opened over it since. Returns what stops it. */
export function listenOutside(inside: () => MaybeElement[], onOutside: () => void): () => void {
  const under = new Set(stack);
  const leave = stackLayer(inside);
  function handle(event: PointerEvent): void {
    const target = event.target as Node | null;
    const over = [...stack].filter((layer) => !under.has(layer));
    if (!over.some((layer) => layer().some((el) => el?.contains(target)))) {
      onOutside();
    }
  }
  document.addEventListener("pointerdown", handle, true);
  return () => {
    leave();
    document.removeEventListener("pointerdown", handle, true);
  };
}

export interface LayerPosition {
  left: string;
  top: string;
  minWidth: string;
}

export interface PlaceOptions {
  /** Which edge of the anchor the layer lines up with. */
  align?: "start" | "end";
  /** Pixels between the anchor and the layer. Defaults to 4. */
  gap?: number;
}

/** A layer that has not been placed yet. */
export const unplaced: LayerPosition = { left: "0px", top: "0px", minWidth: "0px" };

/** Pixels kept between the layer and the edge of the window. */
const edge = 8;

/**
 * Where a `position: fixed` layer goes: under its anchor, or over it when there
 * is more room there, kept inside the window, and at least as wide.
 */
export function placeLayer(
  anchor: HTMLElement,
  layer: HTMLElement,
  { align, gap = 4 }: PlaceOptions = {},
): LayerPosition {
  const box = anchor.getBoundingClientRect();
  // Written straight to the element so the size read below already includes it.
  layer.style.minWidth = `${box.width}px`;
  const width = layer.offsetWidth;
  const height = layer.offsetHeight;
  const below = window.innerHeight - box.bottom - gap - edge;
  const above = box.top - gap - edge;
  const up = height > below && above > below;
  const top = up ? box.top - gap - height : box.bottom + gap;
  const left = align === "end" ? box.right - width : box.left;
  return {
    left: `${Math.max(edge, Math.min(left, window.innerWidth - width - edge))}px`,
    top: `${Math.max(edge, Math.min(top, window.innerHeight - height - edge))}px`,
    minWidth: `${box.width}px`,
  };
}

export function samePlace(a: LayerPosition, b: LayerPosition): boolean {
  return a.left === b.left && a.top === b.top && a.minWidth === b.minWidth;
}

/** Calls `place` now, while the page scrolls, and when the window or either element changes size. Returns what stops it. */
export function followAnchor(
  anchor: HTMLElement,
  layer: HTMLElement,
  place: () => void,
): () => void {
  function onScroll({ target }: Event): void {
    // What scrolls inside the layer does not move it.
    if (!(target instanceof Node && layer.contains(target))) {
      place();
    }
  }
  window.addEventListener("scroll", onScroll, true);
  window.addEventListener("resize", place);
  // A filtered list, a card whose content arrives, a field that grows with its tags.
  const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(place);
  observer?.observe(anchor);
  observer?.observe(layer);
  place();
  return () => {
    window.removeEventListener("scroll", onScroll, true);
    window.removeEventListener("resize", place);
    observer?.disconnect();
  };
}

export interface AttachOptions {
  anchor: HTMLElement;
  layer: HTMLElement;
  align?: PlaceOptions["align"];
  /** Each time it goes elsewhere. It starts at `unplaced`. */
  onPlace: (position: LayerPosition) => void;
  onOutside: () => void;
}

/** All three, for a layer that has just been drawn. Returns what lets go of it, for when it closes. */
export function attachLayer({
  anchor,
  layer,
  align,
  onPlace,
  onOutside,
}: AttachOptions): () => void {
  let last = unplaced;
  function follow(): void {
    const next = placeLayer(anchor, layer, { align });
    if (!samePlace(next, last)) {
      last = next;
      onPlace(next);
    }
  }
  const stops = [
    countLayer(),
    listenOutside(() => [anchor, layer], onOutside),
    followAnchor(anchor, layer, follow),
  ];
  return () => {
    for (const stop of stops) {
      stop();
    }
  };
}

/**
 * Whether a dialog, menu, select or popover is open anywhere. A page-level
 * keyboard shortcut checks this first and stays out of the way:
 * `if (hasOpenLayer()) return`.
 */
export function hasOpenLayer(): boolean {
  return count.get() > 0;
}
