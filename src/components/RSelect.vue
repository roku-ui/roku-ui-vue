<script setup lang="ts" generic="T extends string">
// Choose one value from a list: a button showing the current value, which
// opens a list with the chosen item ticked. Use it instead of a native
// <select>, whose list is drawn by the system and ignores the design. For a
// handful of options that fit in a row, use <RSegmented>.
// Renders .select-trigger, and a .menu placed against it (components.css).
//
// Keyboard follows the ARIA combobox: focus stays on the button, the arrow
// keys move the highlight, Enter / Space choose, Esc closes, a letter jumps to
// the next option that starts with it.
import { computed, nextTick, ref, useId } from 'vue'
import { useAnchored } from '../composables/anchored'
import { useLayer, useOutsidePress } from '../composables/layers'
import { useControlAttrs } from '../utils/attrs'
import { controlFont, groupStarts, revealOption } from '../utils/options'

export interface SelectOption<V extends string = string> {
  value: V
  label: string
  /** A quiet note after the label. */
  note?: string
  /** The heading it stands under: neighbours naming the same group share one. */
  group?: string
  disabled?: boolean
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** What can be chosen, in order. */
  options: readonly SelectOption<T>[]
  /** What is being chosen, for a screen reader: "Sort by", "Language". */
  label: string
  /** Shown on the button when the value matches no option. */
  placeholder?: string
  /** `sm` fits a narrow place: a sidebar, the heading row of a card; `lg` a form that stands alone. */
  size?: 'sm' | 'md' | 'lg'
  /** Fills the row and reads like an input: for a form field. */
  wide?: boolean
  /** Icon class shown before the value. */
  icon?: string
  /** The value is a filter in effect: the button takes the fill of a chosen option. */
  set?: boolean
  /** Which edge of the button the list lines up with. */
  align?: 'start' | 'end'
  /** It cannot be opened now. */
  disabled?: boolean
}>(), {
  size: 'md',
  align: 'start',
})

/** The chosen value. `null` means none is chosen: the placeholder shows. */
const model = defineModel<T | null>({ required: true })

const id = useId()
// `class` and `style` size the box; everything else (id, name, aria-*, listeners) is for the button.
const { box: boxAttrs, control: triggerAttrs } = useControlAttrs()
const root = ref<HTMLElement>()
const list = ref<HTMLElement>()
const font = ref<Record<string, string>>()
const open = ref(false)
const active = ref(0)

const current = computed(() => props.options.find(option => option.value === model.value))
const starts = computed(() => groupStarts(props.options))

const { style } = useAnchored(open, root, list, { align: () => props.align })
useLayer(open)
useOutsidePress(open, () => [root.value, list.value], hide)

function optionId(index: number): string {
  return `${id}-${index}`
}

function groupId(index: number): string {
  return `${id}-group-${index}`
}

function reveal(): void {
  void nextTick(() => revealOption(optionId(active.value)))
}

function show(): void {
  if (open.value || props.disabled) {
    return
  }
  font.value = controlFont(root.value)
  active.value = Math.max(0, props.options.findIndex(option => option.value === model.value))
  open.value = true
  reveal()
}

function hide(): void {
  open.value = false
}

function choose(option: SelectOption<T>): void {
  if (option.disabled) {
    return
  }
  model.value = option.value
  hide()
}

/** Move the highlight by `step`, skipping options that cannot be chosen. */
function move(from: number, step: 1 | -1): void {
  const count = props.options.length
  for (let tries = 0, index = from; tries < count; tries++) {
    index = (index + step + count) % count
    if (!props.options[index]?.disabled) {
      active.value = index
      reveal()
      return
    }
  }
}

function typeAhead(char: string): void {
  const count = props.options.length
  for (let step = 1; step <= count; step++) {
    const index = (active.value + step) % count
    const option = props.options[index]
    if (option && !option.disabled && option.label.toLowerCase().startsWith(char)) {
      active.value = index
      reveal()
      return
    }
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (!open.value) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      show()
    }
    return
  }
  switch (event.key) {
    case 'ArrowDown': {
      event.preventDefault()
      move(active.value, 1)
      break
    }
    case 'ArrowUp': {
      event.preventDefault()
      move(active.value, -1)
      break
    }
    case 'Home': {
      event.preventDefault()
      move(-1, 1)
      break
    }
    case 'End': {
      event.preventDefault()
      move(props.options.length, -1)
      break
    }
    case 'Enter':
    case ' ': {
      // The button's own click would close and reopen the list.
      event.preventDefault()
      const option = props.options[active.value]
      if (option) {
        choose(option)
      }
      break
    }
    case 'Escape': {
      event.preventDefault()
      event.stopPropagation()
      hide()
      break
    }
    case 'Tab': {
      hide()
      break
    }
    default: {
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        typeAhead(event.key.toLowerCase())
      }
    }
  }
}

function onFocusout(event: FocusEvent): void {
  if (!root.value?.contains(event.relatedTarget as Node | null)) {
    hide()
  }
}
</script>

<template>
  <div
    ref="root"
    v-bind="boxAttrs"
    class="anchor"
    :class="{ 'anchor--wide': wide }"
    @focusout="onFocusout"
  >
    <button
      v-bind="triggerAttrs"
      type="button"
      class="select-trigger"
      :class="{ 'is-set': set, 'select-trigger--field': wide, 'select-trigger--sm': size === 'sm', 'select-trigger--lg': size === 'lg' }"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="id"
      :aria-label="label"
      :aria-activedescendant="open ? optionId(active) : undefined"
      :disabled="disabled"
      @click="open ? hide() : show()"
      @keydown="onKeydown"
    >
      <span
        v-if="icon"
        class="select-trigger__icon"
        :class="icon"
        aria-hidden="true"
      />
      <span class="select-trigger__value">{{ current?.label ?? placeholder ?? model }}</span>
      <span
        class="select-trigger__chevron ri ri-chevron-down"
        aria-hidden="true"
      />
    </button>
    <Teleport to="body">
      <Transition name="menu">
        <!-- mousedown.prevent keeps focus on the button, so the keys go on working. -->
        <ul
          v-if="open"
          :id="id"
          ref="list"
          class="popover menu floating"
          :style="[style, font]"
          role="listbox"
          :aria-label="label"
          @mousedown.prevent
        >
          <template
            v-for="(option, index) in options"
            :key="option.value"
          >
            <li
              v-if="starts[index] === index"
              :id="groupId(index)"
              role="presentation"
              class="menu__group"
            >
              {{ option.group }}
            </li>
            <li
              :id="optionId(index)"
              role="option"
              class="menu__item"
              :class="{ 'is-active': index === active }"
              :aria-selected="option.value === model"
              :aria-disabled="option.disabled || undefined"
              :aria-describedby="starts[index] === -1 ? undefined : groupId(starts[index]!)"
              @pointermove="active = index"
              @click="choose(option)"
            >
              <span class="menu__label">{{ option.label }}</span>
              <span
                v-if="option.note"
                class="menu__note"
              >{{ option.note }}</span>
              <span
                v-if="option.value === model"
                class="menu__check ri ri-check"
                aria-hidden="true"
              />
            </li>
          </template>
        </ul>
      </Transition>
    </Teleport>
  </div>
</template>
