import type { MaybeRefOrGetter } from "vue";
import { computed, nextTick, onScopeDispose, ref, toValue, watch } from "vue";

export interface ProgressiveFillOptions {
  /** Milliseconds a batch may take, its layout included, before the page is given a frame. Defaults to 8. */
  budget?: number;
  /** Fill from the end: the latest turns first, for a conversation opened at its end. */
  fromEnd?: boolean;
}

/**
 * Draws a long list a few items at a time instead of all at once: a session
 * of hundreds of turns, each of them Markdown, opens at once and fills in
 * while the reader is already reading. Each batch is sized to `budget`, its
 * layout included, and the page gets a frame between batches. Once drawn, an
 * item stays: Ctrl F, a selection and a link to an anchor in it all work.
 *
 * Draw `items.slice(start, end)`. An item added once all are drawn is drawn at
 * once; call `restart()` when the list is replaced by another (another
 * session), and `reveal(index)` before going to an item that may not be drawn
 * yet. Put `.offscreen` on each item, so what is drawn and out of view costs
 * no layout. Over thousands of items that each stay heavy, use a virtualizer.
 */
export function useProgressiveFill(
  count: MaybeRefOrGetter<number>,
  options: ProgressiveFillOptions = {},
) {
  const budget = options.budget ?? 8;
  const filled = ref(0);
  const total = computed(() => toValue(count));
  /** A fill that has been replaced stops: each one has its own number. */
  let run = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function stop(): void {
    run++;
    clearTimeout(timer);
  }

  function restart(): void {
    stop();
    const mine = run;
    filled.value = 0;
    let batch = 2;
    const step = async (): Promise<void> => {
      if (mine !== run || filled.value >= total.value) {
        return;
      }
      const began = performance.now();
      filled.value = Math.min(total.value, filled.value + batch);
      await nextTick();
      if (mine !== run) {
        return;
      }
      // Lay out now, so the batch is charged for its layout too, not only for its render.
      void document.body.offsetHeight;
      const took = performance.now() - began;
      batch = Math.max(1, Math.round(batch * Math.min(4, budget / Math.max(took, 1))));
      timer = setTimeout(step);
    };
    void step();
  }

  // A list that grows by one at its end (a message sent) is drawn at once, once it is drawn whole.
  watch(total, (now, before) => {
    if (filled.value >= before || filled.value > now) {
      filled.value = now;
    }
  });

  /** Draw at least up to the item at `index`, so the page can go to it. */
  function reveal(index: number): void {
    const need = options.fromEnd ? total.value - index : index + 1;
    if (need > filled.value) {
      filled.value = Math.min(total.value, need);
    }
  }

  if (typeof document !== "undefined") {
    restart();
  }
  onScopeDispose(stop);

  return {
    /** The first item to draw. */
    start: computed(() => (options.fromEnd ? total.value - filled.value : 0)),
    /** One past the last item to draw. */
    end: computed(() => (options.fromEnd ? total.value : filled.value)),
    /** Whether every item is drawn. */
    done: computed(() => filled.value >= total.value),
    /** Draw again from nothing: for a list replaced by another. */
    restart,
    /** Draw at least up to the item at an index, so the page can go to it. */
    reveal,
  };
}
