import { revealOption } from "@roku-ui/core";
import { computed, nextTick, ref, watch } from "vue";

function drawn(id: string): boolean {
  return document.querySelector(`#${CSS.escape(id)}`) !== null;
}

export interface ListCursorOptions {
  /** The keys of the rows the cursor can stand on, in reading order. */
  keys: () => readonly string[];
  /** The id of a row's element: what `aria-activedescendant` names. */
  idOf: (key: string) => string;
  /** Bring the row at an index into view, and so mount it: a virtualizer's `scrollToIndex(index, { align: 'nearest' })`. Defaults to scrolling its element into view. */
  scrollTo?: (index: number) => void;
  /** The first row in view, where a cursor with nowhere to be starts: from a virtualizer's `findItemIndex(scrollOffset)`. Defaults to the first row. */
  firstInView?: () => number;
  /** How many rows Page Up and Page Down move by. Defaults to 10. */
  page?: () => number;
  /** Where the cursor goes when its row leaves the list (filtered out, folded away), before the row now in its place. */
  fallback?: (lost: string) => string | undefined;
}

/**
 * The keyboard cursor of a virtualized list, held by the list rather than by
 * a row. In a virtualized list a row cannot hold the focus: the one walked
 * away from scrolls out, unmounts, and the focus falls to the page with it.
 * So the list itself, which never unmounts, is the one thing that takes the
 * focus, and the row the reader is on is named to it with
 * `aria-activedescendant`: the ARIA pattern made for this. The name is handed
 * over only once the row is drawn, since a name pointing at nothing is read
 * as nothing.
 *
 * Put `tabindex="0"`, a role (`listbox`, `grid`, `feed`), `:aria-activedescendant`
 * and `@keydown="onKeydown"` on the element that scrolls, give each row the id
 * `idOf(key)`, and mark the row whose key is `active` (`aria-selected`, or a
 * class) so the eye finds it too. Up / Down, Home / End and Page Up / Down
 * move. Where the rows are all drawn, give each row the focus instead
 * (`useRovingFocus`, or `RTable` and `RTree`, which keep theirs drawn).
 */
export function useListCursor(options: ListCursorOptions) {
  /** The key of the row the cursor is on. */
  const active = ref<string>();
  /** The id of that row, once it is drawn. */
  const activeDescendant = ref<string>();

  const positions = computed(() => new Map(options.keys().map((key, at) => [key, at])));
  let lastPosition = -1;
  let pointing = 0;

  /** Name the row to the list once it is drawn: after the render that mounts it, and the frame a virtualizer lays it out in. */
  function point(key: string): void {
    const id = options.idOf(key);
    if (activeDescendant.value === id && drawn(id)) {
      return;
    }
    const mine = ++pointing;
    let tries = 0;
    const settle = (): void => {
      if (mine !== pointing) {
        return;
      }
      if (drawn(id) || tries++ > 6) {
        activeDescendant.value = id;
        return;
      }
      requestAnimationFrame(settle);
    };
    void nextTick(() => requestAnimationFrame(settle));
  }

  /** Put the cursor on the row at `position` and bring it into view. */
  function moveTo(position: number): void {
    const keys = options.keys();
    const at = Math.min(keys.length - 1, Math.max(0, position));
    const key = keys[at];
    if (key === undefined) {
      return;
    }
    active.value = key;
    lastPosition = at;
    if (options.scrollTo) {
      options.scrollTo(at);
    } else {
      revealOption(options.idOf(key));
    }
    point(key);
  }

  function moveToKey(key: string): void {
    const position = positions.value.get(key);
    if (position !== undefined) {
      moveTo(position);
    }
  }

  /** The keys of the list: the arrows, Home / End and Page Up / Down. A key it takes has its default prevented. */
  function onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target !== event.currentTarget) {
      return;
    }
    const count = options.keys().length;
    const at = active.value === undefined ? -1 : (positions.value.get(active.value) ?? -1);
    const page = Math.max(1, options.page?.() ?? 10);
    // From nowhere, the first key lands on the first row in view.
    const from = at === -1 ? (options.firstInView?.() ?? 0) : at;
    const to = {
      ArrowDown: at === -1 ? from : from + 1,
      ArrowUp: at === -1 ? from : from - 1,
      Home: 0,
      End: count - 1,
      PageDown: from + page,
      PageUp: from - page,
    }[event.key];
    if (to === undefined || count === 0) {
      return;
    }
    event.preventDefault();
    moveTo(to);
  }

  // A row that leaves takes the cursor to where the reader would look for it next, not to the top.
  watch(positions, (now) => {
    const key = active.value;
    if (key === undefined) {
      return;
    }
    if (now.has(key)) {
      lastPosition = now.get(key)!;
      point(key);
      return;
    }
    const keys = options.keys();
    const fallback = options.fallback?.(key);
    active.value =
      fallback !== undefined && now.has(fallback)
        ? fallback
        : keys[Math.min(keys.length - 1, Math.max(0, lastPosition))];
    if (active.value === undefined) {
      activeDescendant.value = undefined;
    } else {
      lastPosition = now.get(active.value)!;
      point(active.value);
    }
  });

  return {
    /** The key of the row the cursor is on. */
    active,
    /** The id to bind to the list's `aria-activedescendant`: set once the row is drawn. */
    activeDescendant,
    /** Put the cursor on the row at a position and bring it into view. */
    moveTo,
    /** Put the cursor on the row with a key: for a press on it. */
    moveToKey,
    /** Bind to the list's `keydown`. */
    onKeydown,
  };
}
