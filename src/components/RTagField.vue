<script setup lang="ts">
// Several short values typed into one field, each becoming a tag: the labels
// of a note, the addresses a message goes to, the hosts a key is allowed on.
// Use it where any value may be added; to pick several from a fixed list, use
// <RMultiSelect>. With `options` it offers values as they are typed, as
// <RCombobox> does. Renders .tag-field, and a .menu placed against it
// (components.css).
//
// Enter or a comma makes the text a tag; text pasted with commas or lines
// becomes several. Backspace in the empty field takes the last tag back into
// it; each tag has its own button to remove it. A value already there, or one
// `validate` refuses, is not added and stays in the field to be corrected.
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useAnchored } from '../composables/anchored'
import { useLayer, useOutsidePress } from '../composables/layers'
import { useControlAttrs } from '../utils/attrs'
import { createCompositionGuard } from '../utils/ime'
import { controlFont, revealOption } from '../utils/options'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** What the tags are, for a screen reader: "Labels", "Recipients". */
  label: string
  /** Names the button on each tag that removes it: "Remove". The tag says which. */
  removeLabel: string
  /** Shown while there is no tag and no text. */
  placeholder?: string
  /** Values offered under the field as they are typed. Any other value can still be added. */
  options?: readonly string[]
  /** The most tags it takes; the field is hidden once they are there. */
  max?: number
  /** Whether a value may become a tag: `(value) => value.includes('@')`. One refused stays in the field, marked invalid. */
  validate?: (value: string) => boolean
  /** `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. */
  size?: 'sm' | 'md' | 'lg'
  /** Nothing can be added or removed now. */
  disabled?: boolean
}>(), {
  size: 'md',
})

/** The tags, in the order they were added. */
const model = defineModel<string[]>({ required: true })

const id = useId()
const root = ref<HTMLElement>()
const input = ref<HTMLInputElement>()
const list = ref<HTMLElement>()
const font = ref<Record<string, string>>()
const text = ref('')
const invalid = ref(false)
const wanted = ref(false)
const active = ref(-1)
const ime = createCompositionGuard()

// `class` and `style` size the box; everything else (name, id, listeners) is for the <input>.
const { box: boxAttrs, control: inputAttrs } = useControlAttrs()

const full = computed(() => props.max !== undefined && model.value.length >= props.max)

/** The options not taken yet that hold what is typed. */
const shown = computed(() => {
  const typed = text.value.trim().toLowerCase()
  const taken = new Set(model.value)
  return (props.options ?? []).filter(option => !taken.has(option) && option.toLowerCase().includes(typed))
})

const open = computed(() => wanted.value && !full.value && shown.value.length > 0)

const { style, place } = useAnchored(open, root, list)
useLayer(open)
useOutsidePress(open, () => [root.value, list.value], () => {
  wanted.value = false
})

watch(() => shown.value.length, () => void nextTick(place))
watch(text, () => {
  invalid.value = false
})

function optionId(index: number): string {
  return `${id}-${index}`
}

function tagId(index: number): string {
  return `${id}-tag-${index}`
}

/** Make tags of these values. True when every one was taken. */
function add(values: string[]): boolean {
  const next = [...model.value]
  let refused = false
  for (const raw of values) {
    const value = raw.trim()
    if (!value) {
      continue
    }
    if (next.includes(value) || (props.max !== undefined && next.length >= props.max) || props.validate?.(value) === false) {
      refused = true
      continue
    }
    next.push(value)
  }
  if (next.length !== model.value.length) {
    model.value = next
  }
  return !refused
}

/** What stands in the field becomes a tag, or stays there marked. */
function commit(): void {
  if (add([text.value])) {
    text.value = ''
  }
  else {
    invalid.value = true
  }
}

function remove(index: number): void {
  if (props.disabled) {
    return
  }
  model.value = model.value.filter((_, at) => at !== index)
  void nextTick(() => input.value?.focus())
}

function choose(option: string): void {
  add([option])
  text.value = ''
  active.value = -1
  input.value?.focus()
}

function onInput(event: Event): void {
  const value = (event.target as HTMLInputElement).value
  // A comma typed ends a tag; the text after it starts the next.
  if (value.includes(',') && !ime.composing(event as KeyboardEvent)) {
    const parts = value.split(',')
    const rest = parts.pop()!
    const done = add(parts)
    text.value = done ? rest : value
    invalid.value = !done
  }
  else {
    text.value = value
  }
  active.value = -1
  wanted.value = !props.disabled
}

function onPaste(event: ClipboardEvent): void {
  const pasted = event.clipboardData?.getData('text') ?? ''
  if (!/[,\n]/.test(pasted)) {
    return
  }
  event.preventDefault()
  const parts = pasted.split(/[,\n]/)
  if (!add(parts)) {
    invalid.value = true
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (ime.composing(event)) {
    return
  }
  switch (event.key) {
    case 'Enter': {
      const option = open.value ? shown.value[active.value] : undefined
      // Making a tag is not sending the form.
      if (option !== undefined) {
        event.preventDefault()
        choose(option)
      }
      else if (text.value.trim()) {
        event.preventDefault()
        commit()
      }
      break
    }
    case 'Backspace': {
      if (text.value === '' && model.value.length > 0 && !props.disabled) {
        event.preventDefault()
        // The last tag comes back to be corrected.
        text.value = model.value.at(-1)!
        model.value = model.value.slice(0, -1)
      }
      break
    }
    case 'ArrowDown':
    case 'ArrowUp': {
      if (!props.options?.length) {
        break
      }
      event.preventDefault()
      const down = event.key === 'ArrowDown'
      wanted.value = true
      const count = shown.value.length
      if (count > 0) {
        // Round the ends, from none highlighted to the first or the last.
        active.value = active.value === -1 ? (down ? 0 : count - 1) : (active.value + (down ? 1 : -1) + count) % count
        void nextTick(() => revealOption(optionId(active.value)))
      }
      break
    }
    case 'Escape': {
      if (open.value) {
        event.preventDefault()
        event.stopPropagation()
        wanted.value = false
      }
      break
    }
  }
}

function onFocusout(event: FocusEvent): void {
  if (!root.value?.contains(event.relatedTarget as Node | null)) {
    wanted.value = false
    commit()
  }
}

/** A press on the box, between the tags, goes to the field. */
function onBoxDown(event: MouseEvent): void {
  if (event.target === root.value) {
    event.preventDefault()
    input.value?.focus()
  }
}
</script>

<template>
  <div
    ref="root"
    class="tag-field"
    :class="{ 'tag-field--sm': size === 'sm', 'tag-field--lg': size === 'lg' }"
    v-bind="boxAttrs"
    :aria-disabled="disabled || undefined"
    @mousedown="onBoxDown"
    @focusout="onFocusout"
  >
    <span
      v-for="(tag, index) in model"
      :key="tag"
      class="tag-field__tag"
    >
      <span :id="tagId(index)">{{ tag }}</span>
      <button
        type="button"
        class="tag-field__remove"
        :aria-label="removeLabel"
        :aria-describedby="tagId(index)"
        :disabled="disabled"
        @click="remove(index)"
      >
        <span
          class="ri ri-x"
          aria-hidden="true"
        />
      </button>
    </span>
    <input
      v-show="!full"
      v-bind="inputAttrs"
      ref="input"
      class="tag-field__input"
      type="text"
      autocomplete="off"
      enterkeyhint="enter"
      :value="text"
      :role="options?.length ? 'combobox' : undefined"
      :aria-autocomplete="options?.length ? 'list' : undefined"
      :aria-expanded="options?.length ? open : undefined"
      :aria-controls="options?.length ? id : undefined"
      :aria-activedescendant="open && active !== -1 ? optionId(active) : undefined"
      :aria-label="label"
      :aria-invalid="invalid || undefined"
      :placeholder="model.length === 0 ? placeholder : undefined"
      :disabled="disabled"
      @input="onInput"
      @keydown="onKeydown"
      @paste="onPaste"
      @focus="font = controlFont(root)"
      @compositionstart="ime.start"
      @compositionend="ime.end"
    >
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
          <li
            v-for="(option, index) in shown"
            :id="optionId(index)"
            :key="option"
            role="option"
            class="menu__item"
            :class="{ 'is-active': index === active }"
            aria-selected="false"
            @pointermove="active = index"
            @click="choose(option)"
          >
            <span class="menu__label">{{ option }}</span>
          </li>
        </ul>
      </Transition>
    </Teleport>
  </div>
</template>
