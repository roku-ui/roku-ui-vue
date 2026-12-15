<script setup lang="ts">
// A text field that offers values: what is typed is the value, and a list
// under the field suggests ones to pick. Use it where a value outside the list
// is still a valid answer: the id of a model, a path, a tag. Where only the
// listed values are valid, use <RSelect>. Use it instead of an <input> with a
// <datalist>, whose list is drawn by the system and ignores the design.
// Renders .combobox, and a .menu placed against it (components.css).
//
// Keyboard follows the ARIA combobox with a list: focus stays in the field,
// the arrow keys open the list and move the highlight, Enter takes the
// highlighted value, Esc closes. Nothing is highlighted until an arrow key is
// pressed, so Enter on typed text keeps the text.
import { computed, nextTick, ref, useAttrs, useId, watch } from 'vue'
import { useAnchored } from '../composables/anchored'
import { useLayer, useOutsidePress } from '../composables/layers'
import { createCompositionGuard } from '../utils/ime'
import { controlFont, groupStarts, revealOption } from '../utils/options'

export interface ComboboxOption {
  /** What is put in the field when it is chosen. */
  value: string
  /** A quiet note after the value. */
  note?: string
  /** The heading it stands under: neighbours naming the same group share one. */
  group?: string
  disabled?: boolean
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** The values on offer, in order: plain strings, or objects to add a note or disable one. */
  options: readonly (string | ComboboxOption)[]
  /** What is being entered, for a screen reader: "Model", "Path". */
  label: string
  /** Shown while the field is empty. */
  placeholder?: string
  /** `sm` fits a toolbar or the heading row of a card. */
  size?: 'sm' | 'md'
  /** Narrow the list to the options containing what was typed. Turn it off when the app narrows them itself (a search on the server). */
  filter?: boolean
  /** Nothing can be entered now. */
  disabled?: boolean
}>(), {
  size: 'md',
  filter: true,
})

/** The text in the field. */
const model = defineModel<string>({ required: true })

const attrs = useAttrs()
const id = useId()
const root = ref<HTMLElement>()
const list = ref<HTMLElement>()
const font = ref<Record<string, string>>()
const wanted = ref(false)
const active = ref(-1)
// The list is narrowed only by what was typed since it opened: opening it on a
// field that already holds a value shows every option, not just that one.
const typed = ref(false)
const ime = createCompositionGuard()

// `class` and `style` size the box; everything else (name, id, spellcheck) is for the <input>.
const boxAttrs = computed(() => ({ class: attrs.class, style: attrs.style }))
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

const shown = computed<ComboboxOption[]>(() => {
  const all = props.options.map(option => typeof option === 'string' ? { value: option } : option)
  const text = model.value.trim().toLowerCase()
  if (!props.filter || !typed.value || !text) {
    return all
  }
  // The name of a group finds everything under it.
  return all.filter(option => `${option.value} ${option.group ?? ''}`.toLowerCase().includes(text))
})
const starts = computed(() => groupStarts(shown.value))

// With nothing to offer there is no list: the field is a plain text field.
const open = computed(() => wanted.value && shown.value.length > 0)

const { style, place } = useAnchored(open, root, list)
useLayer(open)
useOutsidePress(open, () => [root.value, list.value], hide)

// A narrowed list is shorter: it may fit under the field again.
watch(() => shown.value.length, () => void nextTick(place))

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
  if (wanted.value || props.disabled) {
    return
  }
  typed.value = false
  font.value = controlFont(root.value)
  active.value = -1
  wanted.value = true
}

function hide(): void {
  wanted.value = false
}

function choose(option: ComboboxOption): void {
  if (option.disabled) {
    return
  }
  model.value = option.value
  hide()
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

function onInput(): void {
  typed.value = true
  active.value = -1
  wanted.value = !props.disabled
}

function onKeydown(event: KeyboardEvent): void {
  // The keys of an input method choose a word, not an option.
  if (ime.composing(event)) {
    return
  }
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp': {
      event.preventDefault()
      const down = event.key === 'ArrowDown'
      if (open.value) {
        move(active.value === -1 && !down ? 0 : active.value, down ? 1 : -1)
      }
      else {
        show()
        // Start from the value the field holds, when it is one of the options.
        const current = shown.value.findIndex(option => option.value === model.value)
        if (current === -1) {
          move(down ? -1 : 0, down ? 1 : -1)
        }
        else {
          active.value = current
          reveal()
        }
      }
      break
    }
    case 'Enter': {
      const option = open.value ? shown.value[active.value] : undefined
      if (option) {
        // Taking a value is not sending the form.
        event.preventDefault()
        choose(option)
      }
      else {
        hide()
      }
      break
    }
    case 'Escape': {
      if (open.value) {
        event.preventDefault()
        event.stopPropagation()
        hide()
      }
      break
    }
    case 'Tab': {
      hide()
      break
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
    class="combobox"
    v-bind="boxAttrs"
    @focusout="onFocusout"
  >
    <input
      v-bind="inputAttrs"
      v-model="model"
      class="input"
      :class="{ 'input--sm': size === 'sm' }"
      type="text"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="id"
      :aria-label="label"
      :aria-activedescendant="open && active !== -1 ? optionId(active) : undefined"
      :placeholder="placeholder"
      :disabled="disabled"
      @click="show"
      @input="onInput"
      @keydown="onKeydown"
      @compositionstart="ime.start"
      @compositionend="ime.end"
    >
    <span
      class="combobox__chevron ri ri-chevron-down"
      aria-hidden="true"
    />
    <Teleport to="body">
      <Transition name="menu">
        <!-- mousedown.prevent keeps focus in the field, so typing goes on. -->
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
              <span class="menu__label">{{ option.value }}</span>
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
