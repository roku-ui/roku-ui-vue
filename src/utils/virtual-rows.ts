// Draws only the lines of a long <RTree> or <RTable> that are in view, and a
// little around them, with a spacer above and below that stands for the rest.
// Every line is taken to be as tall as the first one drawn. What scrolls is
// the nearest box around the rows that does, or the page.
import type { Ref } from 'vue'
import { computed, ref, watch } from 'vue'
import { scrollerOf, viewOf } from './drag'

/** Lines drawn beyond each edge of the view, so a short scroll shows no gap. */
const overscan = 8

export interface VirtualRowsOptions {
  enabled: () => boolean | undefined
  /** How many lines there are. */
  count: () => number
  /** The element the lines are drawn in. */
  root: Ref<HTMLElement | undefined>
  /** The spacer drawn before the first line: where line 0 would start. */
  spacer: Ref<HTMLElement | undefined>
  /** Selector of a line, to measure. */
  line: string
}

/** A stretch of the window, top to bottom. */
export interface Area {
  top: number
  bottom: number
}

export function useVirtualRows(options: VirtualRowsOptions) {
  const start = ref(0)
  const end = ref(0)
  /** From the top of a line to the top of the next, in pixels: 2rem until it is measured. */
  const pitch = ref(32)
  /** What scrolls the lines, found again when the layout changes, and what its scroll is heard on. */
  let scroller: Element | undefined
  let heard: EventTarget | undefined
  let frameId = 0

  const enabled = computed(() => Boolean(options.enabled()))

  /** Where line 0 starts, in the coordinates of the window. */
  function origin(): number | undefined {
    return options.spacer.value?.getBoundingClientRect().top
  }

  /** From the top of one line to the top of the next: its height and the gap after it. */
  function measure(): void {
    const first = options.root.value?.querySelector<HTMLElement>(options.line)
    const second = first?.nextElementSibling
    const top = first?.getBoundingClientRect()
    const next = second?.matches(options.line) ? second.getBoundingClientRect() : undefined
    const measured = top && next && next.top > top.top ? next.top - top.top : top?.height
    if (measured && Math.abs(measured - pitch.value) > 0.5) {
      pitch.value = measured
    }
  }

  function update(): void {
    const count = options.count()
    const top = origin()
    if (!scroller || top === undefined) {
      start.value = 0
      end.value = Math.min(count, overscan * 4)
      return
    }
    const view = viewOf(scroller)
    start.value = Math.min(count, Math.max(0, Math.floor((view.top - top) / pitch.value) - overscan))
    end.value = Math.min(count, Math.max(start.value, Math.ceil((view.bottom - top) / pitch.value) + overscan))
  }

  function schedule(): void {
    cancelAnimationFrame(frameId)
    frameId = requestAnimationFrame(update)
  }

  /** Stop hearing the scroll. */
  function unlisten(): void {
    heard?.removeEventListener('scroll', schedule)
    heard = undefined
    cancelAnimationFrame(frameId)
  }

  /** The layout changed: what scrolls, and how tall a line is, may have too. */
  function relayout(): void {
    if (!enabled.value || !options.root.value) {
      return
    }
    scroller = scrollerOf(options.root.value)
    // The page scrolls the window; a box scrolls itself.
    const target = scroller === (document.scrollingElement ?? document.documentElement) ? globalThis : scroller
    if (target !== heard) {
      unlisten()
      target.addEventListener('scroll', schedule, { passive: true })
      heard = target
    }
    measure()
    update()
  }

  /** Scroll line `index` into view, and draw it even where the box could not scroll to it, or there is nothing to focus. */
  function show(index: number): void {
    const top = origin()
    if (!enabled.value || !scroller || top === undefined) {
      return
    }
    const view = viewOf(scroller)
    const lineTop = top + index * pitch.value
    if (lineTop < view.top) {
      scroller.scrollTop -= view.top - lineTop
    }
    else if (lineTop + pitch.value > view.bottom) {
      scroller.scrollTop += lineTop + pitch.value - view.bottom
    }
    update()
    if (index < start.value || index >= end.value) {
      start.value = Math.max(0, index - overscan)
      end.value = Math.min(options.count(), index + overscan + 1)
    }
  }

  /** The lines a box drawn over them touches: their indices, first and last. */
  function linesIn(area: Area): [number, number] | undefined {
    const top = origin()
    if (top === undefined) {
      return undefined
    }
    const first = Math.max(0, Math.floor((area.top - top) / pitch.value))
    const last = Math.min(options.count() - 1, Math.ceil((area.bottom - top) / pitch.value) - 1)
    return first > last ? undefined : [first, last]
  }

  const before = computed(() => start.value * pitch.value)
  const after = computed(() => Math.max(0, options.count() - end.value) * pitch.value)

  watch(
    () => [enabled.value, options.root.value] as const,
    ([on, root], _before, onCleanup) => {
      update()
      if (!on || !root) {
        return
      }
      relayout()
      window.addEventListener('resize', relayout)
      const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(relayout)
      resize?.observe(root)
      onCleanup(() => {
        unlisten()
        window.removeEventListener('resize', relayout)
        resize?.disconnect()
      })
    },
    { immediate: true, flush: 'post' },
  )
  // Rows opened or closed: the box may start or stop scrolling.
  watch(() => options.count(), relayout, { flush: 'post' })

  return { start, end, before, after, show, linesIn }
}
