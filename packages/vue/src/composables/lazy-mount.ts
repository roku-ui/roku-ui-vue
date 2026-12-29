import type { MaybeRefOrGetter } from "vue";
import { onScopeDispose, shallowRef, toValue, watch } from "vue";

export interface LazyMountOptions {
  /** The element that scrolls the groups. Defaults to the page. */
  root?: MaybeRefOrGetter<HTMLElement | null | undefined>;
  /** How far beyond the view a group is mounted ahead, as a CSS margin. Defaults to a screen and more: `1500px 0px`. */
  margin?: string;
}

/**
 * Mounts the groups of a long list only once they come near the view, and
 * keeps them mounted after: tens of thousands of log rows, each a component,
 * are hundreds of megabytes all at once, and a pause of a second on every
 * garbage collection after. A group not mounted yet is a placeholder of about
 * its height; a group mounted stays, so a row opened or scrolled back to is
 * as it was left.
 *
 * Split the rows into groups of about a hundred, give each group a `:ref` of
 * `observe(key)` and draw its rows only while `has(key)`; until then give it
 * a height (rows times a row's height), or `.offscreen` with
 * `--offscreen-size`. Call `reset()` when the list is replaced by another,
 * and `mount(key)` before going to a row in a group not mounted yet.
 */
export function useLazyMount(options: LazyMountOptions = {}) {
  const mounted = shallowRef(new Set<string | number>());
  /** The key of each group drawn now, by its element. */
  const groups = new Map<Element, string | number>();
  /** One `:ref` a key, so a render does not hand Vue a new one for every group. */
  const refs = new Map<string | number, (el: unknown) => void>();
  let watcher: IntersectionObserver | undefined;

  function mount(...add: Array<string | number>): void {
    const fresh = add.filter((key) => !mounted.value.has(key));
    if (fresh.length > 0) {
      mounted.value = new Set([...mounted.value, ...fresh]);
    }
  }

  // Built once the box that scrolls has its ref, which comes after those of the groups in it, and again if it changes.
  const stop = watch(
    () => toValue(options.root),
    (root) => {
      watcher?.disconnect();
      watcher = undefined;
      if (typeof IntersectionObserver === "undefined") {
        // Nothing to watch with: everything is near.
        mount(...groups.values());
        return;
      }
      watcher = new IntersectionObserver(
        (entries) => {
          const near = entries.filter((entry) => entry.isIntersecting);
          // Once mounted it stays: there is nothing more to watch.
          for (const entry of near) {
            watcher?.unobserve(entry.target);
          }
          mount(...near.map((entry) => groups.get(entry.target)!));
        },
        { root: root ?? null, rootMargin: options.margin ?? "1500px 0px" },
      );
      watchUnmounted();
    },
    { immediate: options.root === undefined, flush: "post" },
  );

  function watchUnmounted(): void {
    for (const [el, key] of groups) {
      if (!mounted.value.has(key)) {
        watcher?.observe(el);
      }
    }
  }

  /** The `:ref` of the group with this key: it is mounted once it comes near the view. */
  function observe(key: string | number): (el: unknown) => void {
    let set = refs.get(key);
    if (!set) {
      let current: Element | undefined;
      set = (el: unknown): void => {
        if (current) {
          groups.delete(current);
          watcher?.unobserve(current);
          current = undefined;
        }
        if (!(el instanceof Element)) {
          return;
        }
        current = el;
        groups.set(el, key);
        if (typeof IntersectionObserver === "undefined") {
          mount(key);
        } else if (!mounted.value.has(key)) {
          watcher?.observe(el);
        }
      };
      refs.set(key, set);
    }
    return set;
  }

  /** Forget what was mounted: for a list replaced by another. */
  function reset(): void {
    mounted.value = new Set();
    // The groups drawn now are watched again from nothing.
    watcher?.disconnect();
    watchUnmounted();
  }

  onScopeDispose(() => {
    stop();
    watcher?.disconnect();
  });

  return {
    /** Whether the group with this key is mounted: draw its rows only then. */
    has: (key: string | number): boolean => mounted.value.has(key),
    /** The `:ref` of the group with a key. */
    observe,
    /** Mount these groups now: before going to a row in one. */
    mount,
    /** Forget what was mounted: for a list replaced by another. */
    reset,
  };
}
