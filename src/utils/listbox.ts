// The list that drops from a control: <RSelect>, <RMultiSelect>, <RCombobox>,
// <RTagField>, <RTimeField>. What it holds is theirs; how it opens, where it
// stands, which option is highlighted and when it closes is this, once.
import type { Ref } from 'vue'
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useAnchored } from '../composables/anchored'
import { useLayer, useOutsidePress } from '../composables/layers'
import { createCompositionGuard } from './ime'
import { controlFont, revealOption } from './options'

export interface ListboxOptions {
  /** The control the list drops from: it is placed against it, and a press in it is not a press outside. */
  root: Ref<HTMLElement | undefined>
  /** The list, drawn in the body. */
  list: Ref<HTMLElement | undefined>
  /** How many options the list shows now. */
  count: () => number
  /** Whether the option at an index cannot be chosen. */
  disabled?: (index: number) => boolean
  /** The label of the option at an index, for the letter keys. */
  label?: (index: number) => string
  /** The list is open only while this holds as well: while it has something to offer. */
  when?: () => boolean
  /** Which edge of the control the list lines up with. */
  align?: () => 'start' | 'end'
  /** Closes the list on a press outside it. Defaults to closing it. */
  onOutside?: () => void
}

export function useListbox(options: ListboxOptions) {
  const id = useId()
  /** The list was asked for: it shows while `when` holds too. */
  const wanted = ref(false)
  const open = computed(() => wanted.value && (options.when?.() ?? true))
  /** The highlighted option, or -1. */
  const active = ref(-1)
  /** The control's font, for the labels of a list drawn away from it. */
  const font = ref<Record<string, string>>()
  const ime = createCompositionGuard()
  const disabled = options.disabled ?? (() => false)

  const { style, place } = useAnchored(open, options.root, options.list, { align: options.align })
  useLayer(open)
  useOutsidePress(open, () => [options.root.value, options.list.value], () => (options.onOutside ?? hide)())
  // A narrowed list is shorter: it may fit under the control again.
  watch(options.count, () => void nextTick(place))

  function optionId(index: number): string {
    return `${id}-${index}`
  }

  function groupId(index: number): string {
    return `${id}-group-${index}`
  }

  /** Open it, in the control's font. False when it was open already. */
  function show(): boolean {
    if (wanted.value) {
      return false
    }
    font.value = controlFont(options.root.value)
    wanted.value = true
    return true
  }

  function hide(): void {
    wanted.value = false
  }

  /** Scroll the highlighted option into view once it is drawn. */
  function reveal(): void {
    void nextTick(() => revealOption(optionId(active.value)))
  }

  /** Highlight `index` and bring it into view. */
  function highlight(index: number): void {
    active.value = index
    reveal()
  }

  /** The next option that can be chosen from `from`, going by `step` and round the ends; -1 when there is none. */
  function next(from: number, step: 1 | -1): number {
    const count = options.count()
    for (let tries = 0, index = from; tries < count; tries++) {
      index = (index + step + count) % count
      if (!disabled(index)) {
        return index
      }
    }
    return -1
  }

  /** Move the highlight by `step` from `from`, skipping options that cannot be chosen. */
  function move(from: number, step: 1 | -1): void {
    const index = next(from, step)
    if (index !== -1) {
      highlight(index)
    }
  }

  /** Up or Down from where the highlight is: from none, Down goes to the first and Up to the last. */
  function step(down: boolean): void {
    move(active.value === -1 && !down ? 0 : active.value, down ? 1 : -1)
  }

  /** A letter typed on a list without a field: the next option whose label starts with it. */
  function typeAhead(char: string): void {
    const count = options.count()
    for (let at = 1; at <= count; at++) {
      const index = (active.value + at) % count
      if (!disabled(index) && options.label?.(index).toLowerCase().startsWith(char)) {
        highlight(index)
        return
      }
    }
  }

  /** The focus left the control and the list: it closes. */
  function onFocusout(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null
    if (!options.root.value?.contains(to) && !options.list.value?.contains(to)) {
      hide()
    }
  }

  return { id, wanted, open, active, font, style, place, ime, optionId, groupId, show, hide, reveal, highlight, next, move, step, typeAhead, onFocusout }
}
