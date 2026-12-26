// The list that drops from a control: <RSelect>, <RMultiSelect>, <RCombobox>,
// <RTagField>, <RTimeField>. What it holds is theirs; how it opens, where it
// stands, which option is highlighted and when it closes is this, once.
import type { Ref } from 'vue'
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useAnchored } from '../composables/anchored'
import { useLayer, useOutsidePress } from '../composables/layers'
import { createCompositionGuard } from './ime'
import { controlFont, nextWhere, revealOption } from './options'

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
  /** The option the list starts on, or -1 for the first: the chosen one. With it, options that arrive in an open list are highlighted too. */
  start?: () => number
  /** The list is open only while this holds as well: while it has something to offer. */
  when?: () => boolean
  /** Which edge of the control the list lines up with. */
  align?: () => 'start' | 'end'
  /** Whether the control is disabled: its list does not open. */
  controlDisabled?: () => boolean
  /** The button the list belongs to, which takes the focus back when the list closes with it inside. */
  trigger?: Ref<HTMLElement | undefined>
  /** What else happens when the focus leaves the control and the list: the field's text is taken. */
  onLeave?: () => void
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

  const { style } = useAnchored(open, options.root, options.list, { align: options.align })
  useLayer(open)
  useOutsidePress(open, () => [options.root.value, options.list.value], hide)
  // Options that arrive while the list is open.
  watch(options.count, () => {
    if (options.start && open.value && active.value === -1) {
      highlightStart()
    }
  })

  function optionId(index: number): string {
    return `${id}-${index}`
  }

  function groupId(index: number): string {
    return `${id}-group-${index}`
  }

  /** Open it, in the control's font. False when it was open already or the control is disabled. */
  function show(): boolean {
    if (wanted.value || options.controlDisabled?.()) {
      return false
    }
    font.value = controlFont(options.root.value)
    wanted.value = true
    return true
  }

  /** Close, taking the focus back to the trigger when it was inside the list. */
  function hide(): void {
    if (open.value && options.list.value?.contains(document.activeElement)) {
      options.trigger?.value?.focus()
    }
    wanted.value = false
  }

  /** Highlight `index` and bring it into view, `center` to have the options around it in view too. */
  function highlight(index: number, block?: ScrollLogicalPosition): void {
    active.value = index
    void nextTick(() => revealOption(optionId(index), block))
  }

  /** Highlight where the list starts: at `start`, or the first option that can be chosen. */
  function highlightStart(): void {
    const index = options.start?.() ?? -1
    highlight(index === -1 ? next(-1, 1) : index)
  }

  /** The next option that can be chosen from `from`, going by `step` and round the ends; -1 when there is none. */
  function next(from: number, step: 1 | -1): number {
    return nextWhere(options.count(), disabled, from, step)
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
      options.onLeave?.()
    }
  }

  return { id, wanted, open, active, font, style, ime, optionId, groupId, show, hide, highlight, highlightStart, next, move, step, typeAhead, onFocusout }
}
