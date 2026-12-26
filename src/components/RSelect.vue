<script setup lang="ts" generic="T extends string | number">
// Choose one value from a list: a button showing the current value, which
// opens a list with the chosen item ticked. Use it instead of a native
// <select>, whose list is drawn by the system and ignores the design. For a
// handful of options that fit in a row, use <RSegmented>.
// Renders .select-trigger, and a .select-list placed against it (components.css).
//
// Give `searchLabel` to put a filter field over a list too long to look
// through: the models of every provider, the currencies of the world.
//
// Keyboard follows the ARIA combobox: focus stays on the button, the arrow
// keys move the highlight, Enter / Space choose, Esc closes, a letter jumps to
// the next option that starts with it. With a filter field the focus is in it:
// letters and Space are typed there, and Esc empties it and then closes.
import type { IconSource } from '../utils/icon'
import { computed, nextTick, ref, watch } from 'vue'
import { useControlAttrs } from '../utils/attrs'
import { IconGlyph } from '../utils/icon'
import { useListbox } from '../utils/listbox'
import { filterOptions, groupStarts } from '../utils/options'

export interface SelectOption<V extends string | number = string> {
  value: V
  label: string
  /** A quiet note after the label. */
  note?: string
  /** A line under the label that says what choosing it means. For options whose names do not say it; a fact beside the name is a `note`. */
  description?: string
  /** The heading it stands under: neighbours naming the same group share one. */
  group?: string
  /** Other words a filter field finds it by, which are not shown: the id of a model, the code of a currency. */
  keywords?: readonly string[]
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
  /** Puts a field over the list that narrows it to the options containing what is typed. Its accessible name and placeholder, in the user's language: "Search models". */
  searchLabel?: string
  /** The options are on their way: a spinner in the list, after those that are here. */
  loading?: boolean
  /** Shown in place of the list when the filter matches nothing, in the user's language: "No match". */
  emptyLabel?: string
  /** `sm` fits a narrow place: a sidebar, the heading row of a card; `lg` a form that stands alone. */
  size?: 'sm' | 'md' | 'lg'
  /** Fills the row and reads like an input: for a form field. */
  wide?: boolean
  /** An icon before the value: a class or a component. */
  icon?: IconSource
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

const emit = defineEmits<{
  /** The list was opened: the time to load options that are fetched when they are needed. */
  open: []
}>()

/** The chosen value. `null` means none is chosen: the placeholder shows. */
const model = defineModel<T | null>({ required: true })

// `class` and `style` size the box; everything else (id, name, aria-*, listeners) is for the button.
const { box: boxAttrs, control: triggerAttrs } = useControlAttrs()
const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const layer = ref<HTMLElement>()
const search = ref<HTMLInputElement>()
const query = ref('')

const searchable = computed(() => props.searchLabel !== undefined)
const shown = computed(() => filterOptions(props.options, query.value))
const current = computed(() => props.options.find(option => option.value === model.value))
const starts = computed(() => groupStarts(shown.value))

const { id, open, active, font, style, ime, optionId, groupId, show: drop, hide, highlightStart, move, typeAhead, onFocusout } = useListbox({
  root,
  list: layer,
  count: () => shown.value.length,
  disabled: index => Boolean(shown.value[index]?.disabled),
  label: index => shown.value[index]!.label,
  // While a filter is typed, its best match.
  start: () => query.value ? -1 : shown.value.findIndex(option => option.value === model.value),
  align: () => props.align,
  controlDisabled: () => props.disabled,
  trigger,
})

const activeId = computed(() => open.value && active.value !== -1 ? optionId(active.value) : undefined)

// What was highlighted may be gone: start again from the first match.
watch(query, highlightStart)
function show(): void {
  if (!drop()) {
    return
  }
  emit('open')
  query.value = ''
  highlightStart()
  if (searchable.value) {
    void nextTick(() => search.value?.focus())
  }
}

function choose(option: SelectOption<T>): void {
  if (option.disabled) {
    return
  }
  model.value = option.value
  hide()
}

/** The keys of the button, or of the filter field when there is one. */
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
  // In the field these are its own: Space is typed, Home and End move the caret.
  if (searchable.value && [' ', 'Home', 'End'].includes(event.key)) {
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
      move(Math.max(0, active.value), -1)
      break
    }
    case 'Home': {
      event.preventDefault()
      move(-1, 1)
      break
    }
    case 'End': {
      event.preventDefault()
      move(shown.value.length, -1)
      break
    }
    case 'Enter':
    case ' ': {
      // The button's own click would close and reopen the list.
      event.preventDefault()
      const option = shown.value[active.value]
      if (option) {
        choose(option)
      }
      break
    }
    case 'Escape': {
      event.preventDefault()
      event.stopPropagation()
      if (query.value) {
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
      if (!searchable.value && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        typeAhead(event.key.toLowerCase())
      }
    }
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
      :class="{ 'is-set': set, 'select-trigger--field': wide, 'select-trigger--sm': size === 'sm', 'select-trigger--lg': size === 'lg' }"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="id"
      :aria-label="label"
      :aria-activedescendant="searchable ? undefined : activeId"
      :disabled="disabled"
      @click="open ? hide() : show()"
      @keydown="onKeydown"
    >
      <IconGlyph
        v-if="icon"
        class="select-trigger__icon"
        :icon="icon"
      />
      <span class="select-trigger__value">{{ current?.label ?? placeholder ?? model }}</span>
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
          class="popover floating select-list"
          :style="style"
          @focusout="onFocusout"
        >
          <input
            v-if="searchable"
            ref="search"
            v-model="query"
            class="input input--sm select-list__search"
            type="text"
            role="combobox"
            autocomplete="off"
            spellcheck="false"
            aria-autocomplete="list"
            aria-expanded="true"
            :aria-controls="id"
            :aria-label="searchLabel"
            :aria-activedescendant="activeId"
            :placeholder="searchLabel"
            @keydown="onKeydown"
            @compositionstart="ime.start"
            @compositionend="ime.end"
          >
          <!-- mousedown.prevent keeps focus where the keys are read: the button, or the filter field. -->
          <ul
            :id="id"
            class="menu"
            :style="font"
            role="listbox"
            :aria-label="label"
            :aria-busy="loading || undefined"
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
                :aria-selected="option.value === model"
                :aria-disabled="option.disabled || undefined"
                :aria-describedby="starts[index] === -1 ? undefined : groupId(starts[index]!)"
                @pointermove="active = index"
                @click="choose(option)"
              >
                <span
                  v-if="option.description"
                  class="menu__text"
                >
                  <span class="menu__label">{{ option.label }}</span>
                  <span class="menu__description">{{ option.description }}</span>
                </span>
                <span
                  v-else
                  class="menu__label"
                >{{ option.label }}</span>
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
          <p
            v-if="loading"
            class="select-list__empty"
          >
            <span
              class="spinner"
              aria-hidden="true"
            />
          </p>
          <p
            v-else-if="shown.length === 0 && emptyLabel"
            class="select-list__empty"
          >
            {{ emptyLabel }}
          </p>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
