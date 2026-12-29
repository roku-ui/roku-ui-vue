import type { MaybeRefOrGetter } from "vue";
import { nextTick, onScopeDispose, readonly, ref, toValue, watch } from "vue";
import { scrollerOf, viewOf } from "../utils/drag";

export interface ScrollSpyOptions {
  /** How far under the top of the box a heading counts as reached, in pixels: the height of a sticky header, and a little. Defaults to 96. */
  offset?: number;
}

function heading(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
}

/**
 * Which section of a long page is being read: the last one whose heading has
 * passed the top. For the contents beside an article or a long form: give it
 * the ids of the headings, in order, and mark the link of `current` with
 * `aria-current="true"`. It listens to whatever scrolls them, a panel or the
 * page.
 */
export function useScrollSpy(
  ids: MaybeRefOrGetter<readonly string[]>,
  options: ScrollSpyOptions = {},
) {
  const current = ref("");
  let first: HTMLElement | undefined;
  function read(): void {
    const all = toValue(ids);
    const elements = all.map((id) => heading(id));
    first = elements.find((el) => el !== null) ?? undefined;
    if (!first) {
      current.value = "";
      return;
    }
    const box = scrollerOf(first);
    const line = viewOf(box).top + (options.offset ?? 96);
    let found = all[0]!;
    for (const [at, el] of elements.entries()) {
      if (el && el.getBoundingClientRect().top <= line) {
        found = all[at]!;
      }
    }
    // At the end of the page a short section never reaches the line: the one the address asks for counts.
    const atEnd = box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    const asked = atEnd ? decodeURIComponent(location.hash.slice(1)) : "";
    current.value = asked && all.includes(asked) ? asked : found;
  }

  /** Something scrolled: only what holds the headings moves them. */
  function onScroll(event: Event): void {
    // Headings drawn again since are looked up again.
    if (!first?.isConnected || (event.target as Node).contains(first)) {
      read();
    }
  }

  function refresh(): void {
    void nextTick(() => {
      if (typeof document !== "undefined") {
        read();
      }
    });
  }

  watch(() => [...toValue(ids)], refresh, { immediate: true });
  if (typeof document !== "undefined") {
    // Caught on the way down, so whichever box scrolls is heard, also one that only starts to later.
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    onScopeDispose(() => document.removeEventListener("scroll", onScroll, true));
  }

  return {
    /** The id of the section being read, or `''` when none of them is on the page. */
    current: readonly(current),
    /** Look again, after the headings were drawn later than their ids were known. */
    refresh,
  };
}
