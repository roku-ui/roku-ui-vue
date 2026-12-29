// Keeps what is taken away on the page until it has left, with the classes
// components.css names for Vue's <Transition> and <TransitionGroup>:
// `<name>-enter-from`, `-enter-active`, `-enter-to`, the same for `leave`, and
// `<name>-move`. For the frameworks that have nothing of the kind.
import type { Store } from "./store";
import { createStore } from "./store";

export interface PresenceItem<T> {
  key: number | string;
  item: T;
  /** It was taken away, and is on its way out. */
  leaving: boolean;
}

export interface Presence<T> {
  /** What to draw, in order. */
  items: Store<readonly PresenceItem<T>[]>;
  /** Say what is there now. */
  sync: (next: readonly T[]) => void;
  /** Hand over the element of an item: as its ref, so null is let pass. */
  attach: (key: number | string, el: HTMLElement | null) => void;
  /** To be called when `items` has been drawn. */
  rendered: () => void;
  /** Stop what is moving. */
  destroy: () => void;
}

/** How long the transitions of an element take, in milliseconds. */
function transitionTime(el: HTMLElement): number {
  const { transitionDuration, transitionDelay } = getComputedStyle(el);
  const [durations, delays] = [transitionDuration, transitionDelay].map((list) =>
    (list || "0s")
      .split(",")
      .map((time) => (Number.parseFloat(time) || 0) * (time.trim().endsWith("ms") ? 1 : 1000)),
  ) as [number[], number[]];
  return Math.max(
    ...durations.map((duration, index) => duration && duration + delays[index % delays.length]!),
  );
}

/** Moves an element from `<name>-<phase>-from` to `-to`. Returns what stops it. */
function run(el: HTMLElement, name: string, onEnd?: () => void): () => void {
  const [from, active, to] = ["from", "active", "to"].map((step) => `${name}-${step}`) as [
    string,
    string,
    string,
  ];
  el.classList.add(from, active);
  const time = transitionTime(el);
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function stop(): void {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    el.classList.remove(from, active, to);
  }
  function end(): void {
    stop();
    onEnd?.();
  }
  if (time === 0) {
    end();
    return () => {};
  }
  // The second frame: the first may be the one that paints where it starts.
  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      el.classList.remove(from);
      el.classList.add(to);
      timer = setTimeout(end, time);
    });
  });
  return stop;
}

export function createPresence<T>(name: string, keyOf: (item: T) => number | string): Presence<T> {
  const items = createStore<readonly PresenceItem<T>[]>([]);
  const elements = new Map<number | string, HTMLElement>();
  const entered = new WeakSet<HTMLElement>();
  /** What stops the way in, or the way out, of an item. */
  const running = new Map<number | string, () => void>();
  /** Where the elements stood before the last change. */
  const before = new Map<HTMLElement, DOMRect>();

  function halt(key: number | string): void {
    running.get(key)?.();
    running.delete(key);
  }

  function leave(key: number | string): void {
    const el = elements.get(key);
    const gone = (): void => {
      running.delete(key);
      elements.delete(key);
      items.set(items.get().filter((entry) => entry.key !== key));
    };
    halt(key);
    if (el) {
      let ended = false;
      const stop = run(el, `${name}-leave`, () => {
        ended = true;
        gone();
      });
      if (!ended) {
        running.set(key, stop);
      }
    } else {
      gone();
    }
  }

  /** An element that stood elsewhere goes from there to its place. */
  function move(el: HTMLElement, from: DOMRect): void {
    const to = el.getBoundingClientRect();
    const [x, y] = [from.left - to.left, from.top - to.top];
    if (!x && !y) {
      return;
    }
    el.style.transform = `translate(${x}px, ${y}px)`;
    el.style.transitionDuration = "0s";
    // Read so that it is there before it is let go.
    void el.offsetHeight;
    el.classList.add(`${name}-move`);
    el.style.transform = "";
    el.style.transitionDuration = "";
    setTimeout(() => el.classList.remove(`${name}-move`), transitionTime(el));
  }

  return {
    items,
    sync(next) {
      const current = items.get();
      const keys = new Set(next.map(keyOf));
      const known = new Map(current.map((entry) => [entry.key, entry]));
      const merged = next.map((item): PresenceItem<T> => {
        const entry = known.get(keyOf(item));
        return entry && !entry.leaving && entry.item === item
          ? entry
          : { key: keyOf(item), item, leaving: false };
      });
      const left: Array<number | string> = [];
      for (const [index, entry] of current.entries()) {
        if (!keys.has(entry.key)) {
          merged.splice(index, 0, entry.leaving ? entry : { ...entry, leaving: true });
          if (!entry.leaving) {
            left.push(entry.key);
          }
        } else if (entry.leaving) {
          halt(entry.key);
        }
      }
      if (
        merged.length === current.length &&
        merged.every((entry, index) => entry === current[index])
      ) {
        return;
      }
      for (const [key, el] of elements) {
        if (!known.get(key)?.leaving) {
          before.set(el, el.getBoundingClientRect());
        }
      }
      items.set(merged);
      for (const key of left) {
        leave(key);
      }
    },
    attach(key, el) {
      if (el) {
        elements.set(key, el);
      }
    },
    rendered() {
      for (const { key, leaving } of items.get()) {
        const el = elements.get(key);
        if (!el || leaving) {
          continue;
        }
        if (entered.has(el)) {
          const from = before.get(el);
          if (from) {
            move(el, from);
          }
        } else {
          entered.add(el);
          running.set(key, run(el, `${name}-enter`));
        }
      }
      before.clear();
    },
    destroy() {
      for (const key of running.keys()) {
        halt(key);
      }
    },
  };
}
