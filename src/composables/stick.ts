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
 *
 * `toBottom()` goes on going to the end, frame after frame, until the height
 * holds still: Markdown lays out after it parses, and a virtualizer only knows
 * a row's height once it has drawn it, so the first jump can land short of an
 * end that is still moving. With a virtualizer, pass its own jump,
 * `toBottom(() => list.scrollToIndex(last, { align: 'end' }))`. A scroll the
 * reader did not make (the box clamped as rows are measured) is not taken
 * for the reader leaving.
 */
export function useStickToBottom(target: MaybeRefOrGetter<HTMLElement | null | undefined>, options: StickToBottomOptions = {}) {
  const slack = options.slack ?? 48
  const following = ref(true)
  let last = 0
  let frame = 0
  /** When the reader last touched the box: a wheel, a touch, a key, a press on its scrollbar. */
  let touched = Number.NEGATIVE_INFINITY
  /** Each landing on the end has its number: a newer one ends the older. */
  let landing = 0
  let landingFrame = 0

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

  function onTouch(): void {
    touched = performance.now()
  }

  function onScroll(event: Event): void {
    const el = event.currentTarget as HTMLElement
    const top = el.scrollTop
    const gap = el.scrollHeight - top - el.clientHeight
    // While landing, only the reader's own hand moves it away from the end.
    const theirs = landingFrame === 0 || performance.now() - touched < 500
    if (gap <= 1) {
      following.value = true
    }
    else if (top < last - 1 && theirs) {
      following.value = false
      stopLanding()
    }
    else if (top > last && gap <= slack) {
      following.value = true
    }
    last = top
  }

  function stopLanding(): void {
    landing++
    cancelAnimationFrame(landingFrame)
    landingFrame = 0
  }

  function toBottom(jump?: (() => void) | Event): void {
    stopLanding()
    following.value = true
    const mine = landing
    let height = -1
    let still = 0
    let passes = 0
    const go = (): void => {
      const el = toValue(target)
      if (!el) {
        return
      }
      // `@click="toBottom"` hands it the click.
      if (typeof jump === 'function') {
        jump()
      }
      el.scrollTop = el.scrollHeight
      last = el.scrollTop
    }
    const pass = (): void => {
      landingFrame = 0
      const el = toValue(target)
      if (mine !== landing || !el || !following.value) {
        return
      }
      go()
      // Two frames of the same height, or half a second: what is drawn has settled.
      still = el.scrollHeight === height ? still + 1 : 0
      height = el.scrollHeight
      if (still < 2 && ++passes < 30) {
        landingFrame = requestAnimationFrame(pass)
      }
    }
    go()
    landingFrame = requestAnimationFrame(pass)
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
    for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) {
      el.addEventListener(type, onTouch, { passive: true })
    }
    pin()
    onCleanup(() => {
      changes.disconnect()
      sizes?.disconnect()
      el.removeEventListener('scroll', onScroll)
      for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) {
        el.removeEventListener(type, onTouch)
      }
    })
  }, { immediate: true, flush: 'post' })

  onScopeDispose(() => {
    stop()
    cancelAnimationFrame(frame)
    stopLanding()
  })

  return {
    /** False once the reader has scrolled away from the end. */
    following,
    /** Go to the end and follow again, until what is drawn there has settled. Takes a virtualizer's own jump. */
    toBottom,
  }
}
