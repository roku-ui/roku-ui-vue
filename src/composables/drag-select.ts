import type { MaybeRefOrGetter } from 'vue'
import { computed, onScopeDispose, ref, toValue, watch } from 'vue'

export interface DragSelectOptions {
  /** Selector of the things that can be selected inside the container: `.photo`. */
  items: string
  /** Called as the box grows, with the items it touches. The event carries `shiftKey` and `ctrlKey`, for adding to what is selected. */
  onSelect: (items: HTMLElement[], event: PointerEvent) => void
  /** Called when the drag begins, before the first `onSelect`: keep what is selected now, to add to it. */
  onStart?: (event: PointerEvent) => void
  /** Called when the button is let go after a drag. */
  onEnd?: (event: PointerEvent) => void
}

/** Pixels the pointer moves before a press becomes a drag. */
const threshold = 4

/** Where a press means something else. */
const controls = 'a, button, input, select, textarea, label, [contenteditable], [draggable="true"]'

function swallow(event: MouseEvent): void {
  event.preventDefault()
  event.stopPropagation()
}

/**
 * Selects things by dragging a box over them, as on a desktop: photos in a
 * grid, files in a list. Give it the element that holds them and, inside that
 * element, draw `<div v-if="dragging" class="drag-select" :style="style" />`.
 * It starts with the main button of a mouse, not on a control, and never by
 * touch, where the same gesture scrolls. A drag is no click: the click that
 * would follow it is stopped. Selecting by dragging alone leaves out the
 * keyboard: give each item a checkbox or a click of its own as well.
 */
export function useDragSelect(
  container: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: DragSelectOptions,
) {
  const dragging = ref(false)
  const box = ref({ left: 0, top: 0, right: 0, bottom: 0 })
  // The start is kept in the content of the container, so the box stays on it while it scrolls.
  let start: { x: number, y: number } | undefined
  let last: PointerEvent | undefined

  const style = computed(() => ({
    left: `${box.value.left}px`,
    top: `${box.value.top}px`,
    width: `${box.value.right - box.value.left}px`,
    height: `${box.value.bottom - box.value.top}px`,
  }))

  function update(event: PointerEvent): void {
    const el = toValue(container)
    if (!el || !start) {
      return
    }
    const frame = el.getBoundingClientRect()
    const x = frame.left + start.x - el.scrollLeft
    const y = frame.top + start.y - el.scrollTop
    if (!dragging.value) {
      if (Math.hypot(event.clientX - x, event.clientY - y) < threshold) {
        return
      }
      dragging.value = true
      options.onStart?.(event)
    }
    const area = {
      left: Math.min(x, event.clientX),
      top: Math.min(y, event.clientY),
      right: Math.max(x, event.clientX),
      bottom: Math.max(y, event.clientY),
    }
    // Drawn no further than the container shows; what is selected is what the whole box touches.
    box.value = {
      left: Math.max(area.left, frame.left),
      top: Math.max(area.top, frame.top),
      right: Math.min(area.right, frame.right),
      bottom: Math.min(area.bottom, frame.bottom),
    }
    const touched = [...el.querySelectorAll<HTMLElement>(options.items)].filter((item) => {
      const rect = item.getBoundingClientRect()
      return rect.left < area.right && rect.right > area.left && rect.top < area.bottom && rect.bottom > area.top
    })
    options.onSelect(touched, event)
  }

  function onMove(event: PointerEvent): void {
    last = event
    update(event)
  }

  function onScroll(): void {
    if (dragging.value && last) {
      update(last)
    }
  }

  function listen(on: boolean): void {
    const method = on ? 'addEventListener' : 'removeEventListener'
    window[method]('pointermove', onMove as EventListener)
    window[method]('pointerup', stop as EventListener)
    window[method]('pointercancel', stop as EventListener)
    window[method]('scroll', onScroll, true)
  }

  function stop(event?: PointerEvent): void {
    if (!start) {
      return
    }
    start = undefined
    last = undefined
    listen(false)
    if (dragging.value) {
      dragging.value = false
      if (event) {
        globalThis.addEventListener('click', swallow, { capture: true, once: true })
        // Let go where no click follows, the next real one must get through.
        setTimeout(() => globalThis.removeEventListener('click', swallow, true))
        options.onEnd?.(event)
      }
    }
  }

  function onDown(event: PointerEvent): void {
    const el = toValue(container)
    if (!el || event.button !== 0 || event.pointerType === 'touch' || (event.target as Element).closest?.(controls)) {
      return
    }
    const frame = el.getBoundingClientRect()
    // On the scrollbar of the container.
    if (event.clientX - frame.left > el.clientLeft + el.clientWidth && el.clientWidth > 0) {
      return
    }
    // Dragging would select the text it crosses.
    event.preventDefault()
    start = { x: event.clientX - frame.left + el.scrollLeft, y: event.clientY - frame.top + el.scrollTop }
    last = event
    listen(true)
  }

  watch(() => toValue(container), (el, _before, onCleanup) => {
    if (!el) {
      return
    }
    el.addEventListener('pointerdown', onDown)
    onCleanup(() => el.removeEventListener('pointerdown', onDown))
  }, { immediate: true, flush: 'post' })
  onScopeDispose(() => stop())

  return {
    /** Whether a box is being dragged. */
    dragging,
    /** `left`, `top`, `width` and `height` of the box, for the `.drag-select`. */
    style,
  }
}
