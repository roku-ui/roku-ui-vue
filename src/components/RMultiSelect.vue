<script setup lang="ts" generic="T extends string">
// Choose several values from a list: a button that says what is chosen, which
// opens a list of options with a box each. Choosing does not close the list,
// so eight options are eight presses. Made for the filters of a toolbar
// ("Agent", "Model"); for one value, use <RSelect>.
// Renders .select-trigger, and a .multi-select placed against it (components.css).
//
// It draws no text of its own. Give `searchLabel` to put a filter field over a
// long list, `clearLabel` to offer a way back to nothing chosen.
//
// Keyboard follows the ARIA combobox with a multi-selectable list: the arrow
// keys move the highlight, Enter turns the highlighted option on or off (Space
// too, where there is no field to type in), Ctrl/⌘+A all of them, Esc empties
// the filter and then closes. With a filter field the focus is in it;
// otherwise it stays on the button and a letter jumps to the next option that
// starts with it.
import type { SelectOption } from './RSelect.vue'
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useAnchored } from '../composables/anchored'
import { useLayer, useOutsidePress } from '../composables/layers'
import { useControlAttrs } from '../utils/attrs'
import { createCompositionGuard } from '../utils/ime'
import { controlFont, groupStarts, revealOption } from '../utils/options'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** What can be chosen, in order. */
  options: readonly SelectOption<T>[]
  /** What is being chosen, for a screen reader: "Agent", "Model". */
  label: string
  /** Shown on the button while nothing is chosen: the name of the filter, or what none means ("All agents"). */
  placeholder?: string
  /** What the button says for the chosen options. Left out, it is the first label and how many more: "Claude +2". */
  summary?: (chosen: SelectOption<T>[]) => string
  /** Puts a field over the list that narrows it to the options containing what is typed. Its accessible name and placeholder, in the user's language: "Search agents". */
  searchLabel?: string
  /** Puts an action under the list, while something is chosen, that chooses nothing again. Its text, in the user's language: "Clear". */
  clearLabel?: string
  /** Shown in place of the list when the filter matches nothing, in the user's language: "No match". */
  emptyLabel?: string
  /** `sm` fits a narrow place: a sidebar, the heading row of a card; `lg` a form that stands alone. */
  size?: 'sm' | 'md' | 'lg'
  /** Fills the row and reads like an input: for a form field. */
  wide?: boolean
  /** Icon class shown before the value. */
  icon?: string
  /** Which edge of the button the list lines up with. */
  align?: 'start' | 'end'
  /** It cannot be opened now. */
  disabled?: boolean
}>(), {
  size: 'md',
  align: 'start',
})

/** The chosen values, in the order of the options. Empty means none is chosen: the placeholder shows. */
const model = defineModel<T[]>({ required: true })

const id = useId()
// `class` and `style` size the box; everything else (id, name, aria-*, listeners) is for the button.
const { box: boxAttrs, control: triggerAttrs } = useControlAttrs()
const root = ref<HTMLElement>()
const font = ref<Record<string, string>>()
const trigger = ref<HTMLButtonElement>()
const layer = ref<HTMLElement>()
const list = ref<HTMLElement>()
const search = ref<HTMLInputElement>()
const open = ref(false)
const active = ref(-1)
const query = ref('')
const ime = createCompositionGuard()

const searchable = computed(() => props.searchLabel !== undefined)
const chosen = computed(() => new Set<string>(model.value))
const chosenOptions = computed(() => props.options.filter(option => chosen.value.has(option.value)))

const text = computed(() => {
  const all = chosenOptions.value
  const first = all[0]
  if (!first) {
    return props.placeholder ?? ''
  }
  if (props.summary) {
    return props.summary(all)
  }
  return all.length === 1 ? first.label : `${first.label} +${all.length - 1}`
})

const shown = computed(() => {
  const words = query.value.trim().toLowerCase()
  // The name of a group finds everything under it.
  return words ? props.options.filter(option => `${option.label} ${option.group ?? ''}`.toLowerCase().includes(words)) : props.options
})
const starts = computed(() => groupStarts(shown.value))

const { style, place } = useAnchored(open, root, layer, { align: () => props.align })
useLayer(open)
useOutsidePress(open, () => [root.value, layer.value], () => hide())

// A narrowed list is shorter, and the action under it comes and goes.
watch([() => shown.value.length, () => model.value.length], () => void nextTick(place))
// What was highlighted may be gone: start again from the first match.
watch(query, () => {
  active.value = -1
  move(-1, 1)
})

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
  query.value = ''
  active.value = shown.value.findIndex(option => chosen.value.has(option.value) && !option.disabled)
  font.value = controlFont(root.value)
  open.value = true
  if (active.value === -1) {
    move(-1, 1)
  }
  reveal()
  if (searchable.value) {
    void nextTick(() => search.value?.focus())
  }
}

/** Close, taking the focus back to the button when it was inside the list. */
function hide(): void {
  if (!open.value) {
    return
  }
  if (layer.value?.contains(document.activeElement)) {
    trigger.value?.focus()
  }
  open.value = false
}

/** Written back in the order of the options, not the order they were pressed in. */
function commit(next: Set<string>): void {
  model.value = props.options.filter(option => next.has(option.value)).map(option => option.value)
}

function toggle(option: SelectOption<T> | undefined): void {
  if (!option || option.disabled) {
    return
  }
  const next = new Set(chosen.value)
  if (!next.delete(option.value)) {
    next.add(option.value)
  }
  commit(next)
}

/** Every option in view on; or, when they all are, off. */
function toggleAll(): void {
  const values = shown.value.filter(option => !option.disabled).map(option => option.value)
  const next = new Set(chosen.value)
  const all = values.every(value => next.has(value))
  for (const value of values) {
    if (all) {
      next.delete(value)
    }
    else {
      next.add(value)
    }
  }
  commit(next)
}

function clear(): void {
  model.value = []
}

/** Move the highlight by `step`, skipping options that cannot be chosen. */
function move(from: number, step: 1 | -1): void {
  const count = shown.value.length
  for (let tries = 0, index = from; tries < count; tries++) {
    index = (index + step + count) % count
    if (!shown.value[index]?.disabled) {
      active.value = index
      reveal()
      return
    }
  }
}

function typeAhead(char: string): void {
  const count = shown.value.length
  for (let step = 1; step <= count; step++) {
    const index = (active.value + step) % count
    const option = shown.value[index]
    if (option && !option.disabled && option.label.toLowerCase().startsWith(char)) {
      active.value = index
      reveal()
      return
    }
  }
}

/** The keys of the button (without a filter field) and of the filter field. */
function onKeydown(event: KeyboardEvent): void {
  if (ime.composing(event)) {
    return
  }
  if (!open.value) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      show()
    }
    return
  }
  const typing = searchable.value
  switch (event.key) {
    case 'ArrowDown': {
      event.preventDefault()
      move(active.value, 1)
      break
    }
    case 'ArrowUp': {
      event.preventDefault()
      move(active.value === -1 ? 0 : active.value, -1)
      break
    }
    case 'Home':
    case 'End': {
      // In the field these move the caret.
      if (!typing) {
        event.preventDefault()
        move(event.key === 'Home' ? -1 : shown.value.length, event.key === 'Home' ? 1 : -1)
      }
      break
    }
    case 'Enter': {
      event.preventDefault()
      toggle(shown.value[active.value])
      break
    }
    case 'Escape': {
      event.preventDefault()
      event.stopPropagation()
      if (typing && query.value) {
        query.value = ''
      }
      else {
        hide()
      }
      break
    }
    case 'Tab': {
      // The list is at the end of <body>: go on from the button instead.
      hide()
      break
    }
    default: {
      const command = event.ctrlKey || event.metaKey
      if (command && event.key.toLowerCase() === 'a') {
        // With text in the field, this selects the text.
        if (!typing || !query.value) {
          event.preventDefault()
          toggleAll()
        }
      }
      else if (!typing && !command && !event.altKey) {
        if (event.key === ' ') {
          // The button's own click would close the list.
          event.preventDefault()
          toggle(shown.value[active.value])
        }
        else if (event.key.length === 1) {
          typeAhead(event.key.toLowerCase())
        }
      }
    }
  }
}

function onFocusout(event: FocusEvent): void {
  const next = event.relatedTarget as Node | null
  if (!root.value?.contains(next) && !layer.value?.contains(next)) {
    open.value = false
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
      ref="trigger"
      type="button"
      class="select-trigger"
      :class="{ 'is-set': model.length > 0, 'select-trigger--field': wide, 'select-trigger--sm': size === 'sm', 'select-trigger--lg': size === 'lg' }"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="id"
      :aria-label="label"
      :aria-activedescendant="open && !searchable && active !== -1 ? optionId(active) : undefined"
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
      <span class="select-trigger__value">{{ text }}</span>
      <span
        class="select-trigger__chevron ri ri-chevron-down"
        aria-hidden="true"
      />
    </button>
    <Teleport to="body">
      <Transition name="menu">
        <div
          v-if="open"
          ref="layer"
          class="popover floating multi-select"
          :style="style"
          @focusout="onFocusout"
        >
          <input
            v-if="searchable"
            ref="search"
            v-model="query"
            class="input input--sm multi-select__search"
            type="text"
            role="combobox"
            autocomplete="off"
            spellcheck="false"
            aria-autocomplete="list"
            aria-expanded="true"
            :aria-controls="id"
            :aria-label="searchLabel"
            :aria-activedescendant="active === -1 ? undefined : optionId(active)"
            :placeholder="searchLabel"
            @keydown="onKeydown"
            @compositionstart="ime.start"
            @compositionend="ime.end"
          >
          <!-- mousedown.prevent keeps focus where the keys are read: the button, or the filter field. -->
          <ul
            :id="id"
            ref="list"
            class="menu"
            :style="font"
            role="listbox"
            aria-multiselectable="true"
            :aria-label="label"
            @mousedown.prevent
          >
            <template
              v-for="(option, index) in shown"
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
                :aria-selected="chosen.has(option.value)"
                :aria-disabled="option.disabled || undefined"
                :aria-describedby="starts[index] === -1 ? undefined : groupId(starts[index]!)"
                @pointermove="active = index"
                @click="toggle(option)"
              >
                <span
                  class="menu__box"
                  aria-hidden="true"
                />
                <span class="menu__label">{{ option.label }}</span>
                <span
                  v-if="option.note"
                  class="menu__note"
                >{{ option.note }}</span>
              </li>
            </template>
          </ul>
          <p
            v-if="shown.length === 0 && emptyLabel"
            class="multi-select__empty"
          >
            {{ emptyLabel }}
          </p>
          <div
            v-if="clearLabel && model.length > 0"
            class="multi-select__foot"
            @mousedown.prevent
          >
            <button
              type="button"
              class="menu__item"
              tabindex="-1"
              @click="clear"
            >
              {{ clearLabel }}
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
