import type { MaybeRefOrGetter } from 'vue'
import { nextTick, onScopeDispose, ref, toValue, watch } from 'vue'
import { dragControls, dragThreshold, edgeScroll, scrollerOf, swallowClick, viewOf } from '../utils/drag'

export interface SortableOptions {
  /** Selector of the things that are put in order, inside the container: `.list-row`. */
  items: string
  /** Selector of the grip inside an item that drags it: `.sort-handle`. Without one the whole item drags, with a mouse only, since on a touch screen the same gesture scrolls. */
  handle?: string
  /** Down a column (`y`, the default) or along a row (`x`). */
  axis?: 'x' | 'y'
  /** No item can be moved now: while a search narrows the list, whose order is then not the list's. */
  disabled?: MaybeRefOrGetter<boolean>
  /** The item at `from` was put at `to`, both counted in the order before the move. Move it in the array the items are drawn from. */
  onMove: (from: number, to: number) => void
}

/** What a drag holds while it lasts. */
interface Drag {
  item: HTMLElement
  items: HTMLElement[]
  /** The items as they were when the press began, in the coordinates of the window then. */
  rects: DOMRect[]
  from: number
  to: number
  /** How far each other item is moved out of the way now: only a change is written. */
  shifts: number[]
  /** Where the press began, and where the scroller stood then. */
  pointer: number
  scroll: number
  scroller: Element
  last: PointerEvent
  moved: boolean
}

/**
 * Puts things in order by dragging them: the tracks of a playlist, the steps
 * of a routine, the columns of a board. Each item moves out of the way of the
 * one dragged, and the order changes only when it is let go: `onMove` says
 * from where to where, and the app moves it in its array. Near the edge of
 * what scrolls the drag scrolls it; Esc puts the item back. From the keyboard,
 * Alt with an arrow key moves the focused item (or its grip) by one. Give each
 * item a grip, a `<button class="sort-handle">` with a `label`, so that a
 * finger and the keyboard can move it; `items` must be the elements the app
 * draws in that order, with a `key` each.
 */
export function useSortable(
  container: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: SortableOptions,
) {
  const dragging = ref(false)
  const axis = options.axis ?? 'y'
  let drag: Drag | undefined
  let frameId = 0

  const along = (event: { clientX: number, clientY: number }): number => axis === 'y' ? event.clientY : event.clientX
  const start = (rect: DOMRect): number => axis === 'y' ? rect.top : rect.left
  const length = (rect: DOMRect): number => axis === 'y' ? rect.height : rect.width
  const scrollKey = axis === 'y' ? 'scrollTop' : 'scrollLeft'
  const translate = (by: number): string => by === 0 ? '' : axis === 'y' ? `translate3d(0, ${by}px, 0)` : `translate3d(${by}px, 0, 0)`

  function itemsOf(el: HTMLElement): HTMLElement[] {
    return [...el.querySelectorAll<HTMLElement>(options.items)]
  }

  /** How far the dragged item has gone, scrolling included. */
  function offset(current: Drag): number {
    return along(current.last) - current.pointer + current.scroller[scrollKey] - current.scroll
  }

  /** Where the item would land, and the others out of its way. */
  function layout(current: Drag): void {
    const { rects, from, items, item } = current
    const by = offset(current)
    const centre = start(rects[from]!) + length(rects[from]!) / 2 + by
    let to = from
    for (let i = from + 1; i < rects.length; i++) {
      if (centre > start(rects[i]!) + length(rects[i]!) / 2) {
        to = i
      }
    }
    for (let i = from - 1; i >= 0; i--) {
      if (centre < start(rects[i]!) + length(rects[i]!) / 2) {
        to = i
      }
    }
    current.to = to
    // The room the dragged item takes: its length and the gap after it.
    const neighbour = rects[from + 1] ?? rects[from - 1]
    const gap = neighbour
      ? Math.abs(start(neighbour) - start(rects[from]!)) - (start(neighbour) > start(rects[from]!) ? length(rects[from]!) : length(neighbour))
      : 0
    const room = length(rects[from]!) + Math.max(gap, 0)
    for (const [i, other] of items.entries()) {
      if (other === item) {
        continue
      }
      const shift = i > from && i <= to ? -room : i < from && i >= to ? room : 0
      if (current.shifts[i] !== shift) {
        current.shifts[i] = shift
        other.style.transform = translate(shift)
      }
    }
    item.style.transform = translate(by)
  }

  function scrollAtEdge(time: number, before: number): void {
    if (!drag?.moved) {
      return
    }
    const view = viewOf(drag.scroller)
    const by = edgeScroll(along(drag.last), drag.pointer, axis === 'y' ? view.top : view.left, axis === 'y' ? view.bottom : view.right, time - before)
    if (by !== 0) {
      drag.scroller[scrollKey] += by
    }
    frameId = requestAnimationFrame(next => scrollAtEdge(next, time))
  }

  function onMovePointer(event: PointerEvent): void {
    if (!drag) {
      return
    }
    drag.last = event
    if (!drag.moved) {
      if (Math.abs(along(event) - drag.pointer) < dragThreshold) {
        return
      }
      drag.moved = true
      dragging.value = true
      drag.item.classList.add('is-dragging')
      for (const other of drag.items) {
        if (other !== drag.item) {
          other.style.transition = 'transform var(--duration-base) var(--ease)'
        }
      }
      frameId = requestAnimationFrame(time => scrollAtEdge(time, time))
    }
    layout(drag)
  }

  function onScroll(): void {
    if (drag?.moved) {
      layout(drag)
    }
  }

  function onKeyWhileDragging(event: KeyboardEvent): void {
    if (event.key === 'Escape' && drag?.moved) {
      // Only the drag: what is behind it (a dialog, a pane) stays open.
      event.preventDefault()
      event.stopPropagation()
      // The button is still down.
      globalThis.addEventListener('pointerup', swallowClick, { once: true })
      stop()
    }
  }

  function listen(on: boolean): void {
    const method = on ? 'addEventListener' : 'removeEventListener'
    window[method]('pointermove', onMovePointer as EventListener)
    window[method]('pointerup', onUp as EventListener)
    window[method]('pointercancel', stop as EventListener)
    window[method]('scroll', onScroll, true)
    window[method]('keydown', onKeyWhileDragging as EventListener, true)
  }

  /** Put every item back as it was drawn. */
  function stop(): void {
    if (!drag) {
      return
    }
    cancelAnimationFrame(frameId)
    listen(false)
    for (const other of drag.items) {
      other.style.transform = ''
      other.style.transition = ''
    }
    drag.item.classList.remove('is-dragging')
    drag = undefined
    dragging.value = false
  }

  function onUp(): void {
    const ended = drag
    if (!ended) {
      return
    }
    stop()
    if (ended.moved) {
      swallowClick()
      if (ended.to !== ended.from) {
        options.onMove(ended.from, ended.to)
      }
    }
  }

  function onDown(event: PointerEvent): void {
    const el = toValue(container)
    const target = event.target as Element
    if (!el || drag || event.button !== 0 || toValue(options.disabled)) {
      return
    }
    const item = target.closest?.<HTMLElement>(options.items)
    if (!item || !el.contains(item)) {
      return
    }
    // A control in the item has a press of its own; the item itself may be a link.
    const control = target.closest(dragControls)
    if (options.handle ? !target.closest(options.handle) : event.pointerType === 'touch' || (control && control !== item && item.contains(control))) {
      return
    }
    const items = itemsOf(el)
    const from = items.indexOf(item)
    if (from === -1) {
      return
    }
    // Dragging would select the text it crosses. That also keeps the focus where it was: give it to the grip, so the keys go on from there.
    event.preventDefault()
    const focusable = target.closest<HTMLElement>('button, a[href], [tabindex]')
    if (focusable && item.contains(focusable)) {
      focusable.focus({ preventScroll: true })
    }
    const scroller = scrollerOf(el, axis)
    drag = { item, items, rects: items.map(other => other.getBoundingClientRect()), from, to: from, shifts: items.map(() => 0), pointer: along(event), scroll: scroller[scrollKey], scroller, last: event, moved: false }
    listen(true)
  }

  /** Alt with an arrow moves the focused item by one, and keeps the focus on it. */
  function onKeydown(event: KeyboardEvent): void {
    const el = toValue(container)
    const keys = axis === 'y' ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 }
    const step = keys[event.key as keyof typeof keys]
    if (!el || !event.altKey || event.ctrlKey || event.metaKey || step === undefined || toValue(options.disabled)) {
      return
    }
    const target = event.target as HTMLElement
    const item = target.closest<HTMLElement>(options.items)
    if (!item || (options.handle ? !target.closest(options.handle) : target !== item)) {
      return
    }
    const items = itemsOf(el)
    const from = items.indexOf(item)
    const to = from + step
    if (from === -1 || to < 0 || to >= items.length) {
      return
    }
    event.preventDefault()
    // The item is moved in the page, which takes the focus away from it.
    const handles = options.handle ? [...item.querySelectorAll<HTMLElement>(options.handle)] : []
    const which = handles.findIndex(handle => handle.contains(target))
    options.onMove(from, to)
    void nextTick(() => {
      const moved = itemsOf(el)[to]
      const again = which === -1 ? moved : moved?.querySelectorAll<HTMLElement>(options.handle!)[which]
      again?.focus()
      again?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    })
  }

  watch(() => toValue(container), (el, _before, onCleanup) => {
    if (!el) {
      return
    }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('keydown', onKeydown)
    onCleanup(() => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('keydown', onKeydown)
    })
  }, { immediate: true, flush: 'post' })
  onScopeDispose(stop)

  return {
    /** Whether an item is being dragged. */
    dragging,
  }
}
