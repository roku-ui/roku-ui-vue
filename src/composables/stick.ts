import type { MaybeRefOrGetter } from 'vue'
import { onScopeDispose, ref, toValue, watch } from 'vue'

export interface StickToBottomOptions {
  /** How near the end, in px, a reader scrolling down is taken to be back at it. Defaults to 48. */
  slack?: number
}

/**
 * Keeps a scrolling box at its end while its content grows: the list of a
 * conversation while an answer streams in. It follows until the reader scrolls
 * up, and follows again once they are back at the end. The reader's own
 * scrolling decides, never how far the end has moved away, so a long answer
 * does not pull the page out of their hands and does not stop being followed.
 *
 * Pass the element that scrolls (`.chat__scroll`). Show a "latest" button while
 * `following` is false, and call `toBottom()` from it and after the person
 * sends a message.
 */
export function useStickToBottom(target: MaybeRefOrGetter<HTMLElement | null | undefined>, options: StickToBottomOptions = {}) {
  const slack = options.slack ?? 48
  const following = ref(true)
  let last = 0
  let frame = 0

  function pin(): void {
    frame = 0
    const el = toValue(target)
    if (!el || !following.value) {
      return
    }
    el.scrollTop = el.scrollHeight
    last = el.scrollTop
  }

  function schedule(): void {
    if (following.value && frame === 0) {
      frame = requestAnimationFrame(pin)
    }
  }

  function onScroll(event: Event): void {
    const el = event.currentTarget as HTMLElement
    const top = el.scrollTop
    const gap = el.scrollHeight - top - el.clientHeight
    if (gap <= 1) {
      following.value = true
    }
    else if (top < last - 1) {
      following.value = false
    }
    else if (top > last && gap <= slack) {
      following.value = true
    }
    last = top
  }

  function toBottom(): void {
    following.value = true
    pin()
    // Once more after the frame, for what is mounted in answer to the same change.
    schedule()
  }

  const stop = watch(() => toValue(target), (el, _old, onCleanup) => {
    if (!el) {
      return
    }
    const sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(schedule)
    function observeChildren(): void {
      for (const child of el!.children) {
        sizes?.observe(child)
      }
    }
    const changes = new MutationObserver(() => {
      observeChildren()
      schedule()
    })
    changes.observe(el, { childList: true, subtree: true, characterData: true })
    sizes?.observe(el)
    observeChildren()
    el.addEventListener('scroll', onScroll, { passive: true })
    pin()
    onCleanup(() => {
      changes.disconnect()
      sizes?.disconnect()
      el.removeEventListener('scroll', onScroll)
    })
  }, { immediate: true, flush: 'post' })

  onScopeDispose(() => {
    stop()
    cancelAnimationFrame(frame)
  })

  return {
    /** False once the reader has scrolled away from the end. */
    following,
    /** Go to the end and follow again. */
    toBottom,
  }
}
