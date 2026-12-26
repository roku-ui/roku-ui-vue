import type { MaybeRefOrGetter, Ref } from 'vue'
import { nextTick, onScopeDispose, ref, toValue, watch } from 'vue'
import { useResize } from '../utils/resize'

export interface AnchoredOptions {
  /** Which edge of the anchor the layer lines up with. Defaults to `start`. */
  align?: MaybeRefOrGetter<'start' | 'end'>
  /** Pixels between the anchor and the layer. Defaults to 4. */
  gap?: number
}

/** Pixels kept between the layer and the edge of the window. */
const edge = 8

/**
 * Places a floating layer against the element that opened it: under it, or
 * over it when there is more room there, kept inside the window, and at least
 * as wide as the anchor. The layer must be `position: fixed` (the `.floating`
 * class) and should be teleported to <body>, so no scrolling box can clip it.
 * It follows the anchor while the page scrolls, and when either changes size.
 *
 * Bind the returned `style` to the layer. <RSelect> and <RPopover> already do
 * this; use it for a layer of your own (a date picker, a colour picker).
 */
export function useAnchored(
  open: Ref<boolean>,
  anchor: Ref<HTMLElement | null | undefined>,
  layer: Ref<HTMLElement | null | undefined>,
  options: AnchoredOptions = {},
) {
  const style = ref<{ left: string, top: string, minWidth: string }>({ left: '0px', top: '0px', minWidth: '0px' })
  const gap = options.gap ?? 4

  function place(): void {
    const box = anchor.value?.getBoundingClientRect()
    const el = layer.value
    if (!box || !el) {
      return
    }
    // Written straight to the element so the size read below already includes it.
    el.style.minWidth = `${box.width}px`
    const width = el.offsetWidth
    const height = el.offsetHeight
    const below = window.innerHeight - box.bottom - gap - edge
    const above = box.top - gap - edge
    const up = height > below && above > below
    const top = up ? box.top - gap - height : box.bottom + gap
    const left = toValue(options.align) === 'end' ? box.right - width : box.left
    style.value = {
      left: `${Math.max(edge, Math.min(left, window.innerWidth - width - edge))}px`,
      top: `${Math.max(edge, Math.min(top, window.innerHeight - height - edge))}px`,
      minWidth: `${box.width}px`,
    }
  }

  function listen(on: boolean): void {
    if (globalThis.window === undefined) {
      return
    }
    const method = on ? 'addEventListener' : 'removeEventListener'
    window[method]('scroll', place, true)
    window[method]('resize', place)
  }

  watch(open, (on) => {
    listen(on)
    if (on) {
      void nextTick(place)
    }
  }, { immediate: true })
  onScopeDispose(() => listen(false))
  // A filtered list, a card whose content arrives, a field that grows with its tags.
  useResize(() => open.value ? [anchor.value, layer.value] : [], place)

  return {
    /** Recompute the position, after the anchor moved in some other way. */
    place,
    /** `left`, `top` and `min-width` for the layer. */
    style,
  }
}
