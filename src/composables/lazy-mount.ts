import type { MaybeRefOrGetter } from 'vue'
import { nextTick, onScopeDispose, shallowRef, toValue } from 'vue'

export interface LazyMountOptions {
  /** The element that scrolls the groups. Defaults to the page. */
  root?: MaybeRefOrGetter<HTMLElement | null | undefined>
  /** How far beyond the view a group is mounted ahead, as a CSS margin. Defaults to a screen and more: `1500px 0px`. */
  margin?: string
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
  const mounted = shallowRef(new Set<string | number>())
  const keys = new WeakMap<Element, string | number>()
  let watcher: IntersectionObserver | undefined
  /** Groups drawn before the box that scrolls them has its ref: watched once it has. */
  let waiting: Element[] = []

  function mount(...add: Array<string | number>): void {
    const fresh = add.filter(key => !mounted.value.has(key))
    if (fresh.length > 0) {
      mounted.value = new Set([...mounted.value, ...fresh])
    }
  }

  function observer(): IntersectionObserver | undefined {
    if (!watcher && typeof IntersectionObserver !== 'undefined') {
      watcher = new IntersectionObserver((entries) => {
        const near = entries.filter(entry => entry.isIntersecting)
        // Once mounted it stays: there is nothing more to watch.
        for (const entry of near) {
          watcher?.unobserve(entry.target)
        }
        mount(...near.map(entry => keys.get(entry.target)!))
      }, { root: toValue(options.root) ?? null, rootMargin: options.margin ?? '1500px 0px' })
    }
    return watcher
  }

  /** The `:ref` of the group with this key: it is mounted once it comes near the view. */
  function observe(key: string | number) {
    return (el: unknown): void => {
      if (!(el instanceof Element) || mounted.value.has(key)) {
        return
      }
      keys.set(el, key)
      if (typeof IntersectionObserver === 'undefined') {
        // Nothing to watch with: everything is near.
        mount(key)
        return
      }
      // A group's ref is set before that of the box around it, which the watcher needs.
      if (watcher) {
        watcher.observe(el)
        return
      }
      waiting.push(el)
      if (waiting.length === 1) {
        void nextTick(() => {
          const els = waiting
          waiting = []
          for (const one of els) {
            observer()?.observe(one)
          }
        })
      }
    }
  }

  /** Forget what was mounted: for a list replaced by another. */
  function reset(): void {
    watcher?.disconnect()
    watcher = undefined
    waiting = []
    mounted.value = new Set()
  }

  onScopeDispose(() => watcher?.disconnect())

  return {
    /** Whether the group with this key is mounted: draw its rows only then. */
    has: (key: string | number): boolean => mounted.value.has(key),
    /** The `:ref` of the group with a key. */
    observe,
    /** Mount these groups now: before going to a row in one. */
    mount,
    /** Forget what was mounted: for a list replaced by another. */
    reset,
  }
}
