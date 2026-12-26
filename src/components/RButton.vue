<script setup lang="ts">
// The button: text, an icon and text, or an icon alone. One component for all
// three, so they share their variants, sizes and states.
//
// Without text it is a square holding the icon, and `label` is what names it:
// for a screen reader, and as its tooltip (v-tooltip, not the browser's). Give `copy` and the press copies
// that text and shows a tick for a moment. `loading` puts a spinner in place
// of the icon and stops the press.
// Renders .btn, or .icon-btn when there is no text (components.css). A link
// that looks like a button is not this: write `<a class="btn">`.
import type { IconSource } from '../utils/icon'
import { computed, onMounted, warn } from 'vue'
import { useCopy } from '../composables/copy'
import { vTooltip } from '../composables/tooltip'
import { IconGlyph } from '../utils/icon'

const props = withDefaults(defineProps<{
  /** `primary` is the main action of a view, one per view. `secondary` is a quiet filled button, `ghost` has no fill until hovered, `danger` destroys something. Left out: `secondary` with text, `ghost` for an icon alone. */
  variant?: 'secondary' | 'primary' | 'ghost' | 'danger'
  /** `sm` inside a row or beside small text, `lg` for a main control. */
  size?: 'sm' | 'md' | 'lg'
  /** An icon: a class, e.g. `i-jannchie-play`, or a component. Before the text; without text it is the whole button. */
  icon?: IconSource
  /** What the button does, in the user's language: its accessible name and tooltip. Required when there is no text. */
  label?: string
  /** The press copies this text, and the icon turns to a tick for a moment. A function is called at the press, for text that is costly to build. */
  copy?: string | (() => string)
  /** Said in place of `label` for a moment after copying: "Copied". */
  copiedLabel?: string
  /** Work started by the press is under way: a spinner takes the place of the icon and it cannot be pressed. */
  loading?: boolean
  /** Makes it a toggle: pass its on/off state. Leave out for a plain button. */
  pressed?: boolean
  /** A circle instead of a rounded square, for an icon alone. */
  round?: boolean
  /** Fills the row, for a button with text. */
  wide?: boolean
  /** It cannot be pressed now. */
  disabled?: boolean
  /** `submit` sends the form it is in. */
  type?: 'button' | 'submit' | 'reset'
}>(), {
  variant: undefined,
  size: 'md',
  icon: undefined,
  label: undefined,
  copy: undefined,
  copiedLabel: undefined,
  pressed: undefined,
  type: 'button',
})

const emit = defineEmits<{
  /** After a press that copies: whether the text reached the clipboard. */
  copied: [ok: boolean]
}>()

const slots = defineSlots<{
  /** The text. Left out, the button is the icon alone and needs a `label`. */
  default?: () => unknown
}>()

const { copied, copy: write } = useCopy()

const iconOnly = computed(() => !slots.default)
const copies = computed(() => props.copy !== undefined)
const name = computed(() => (copied.value && props.copiedLabel ? props.copiedLabel : props.label))

const glyph = computed(() => {
  if (!copies.value) {
    return props.icon
  }
  return copied.value ? 'ri ri-check' : (props.icon ?? 'ri ri-copy')
})

const classes = computed(() => {
  const { variant, size } = props
  if (iconOnly.value) {
    return ['icon-btn', {
      'icon-btn--filled': variant === 'secondary',
      'icon-btn--primary': variant === 'primary',
      'icon-btn--danger': variant === 'danger',
      'icon-btn--sm': size === 'sm',
      'icon-btn--lg': size === 'lg',
      'icon-btn--round': props.round,
    }]
  }
  return ['btn', {
    'btn--primary': variant === 'primary',
    'btn--ghost': variant === 'ghost',
    'btn--danger': variant === 'danger',
    'btn--sm': size === 'sm',
    'btn--lg': size === 'lg',
    'btn--wide': props.wide,
  }]
})

async function press(): Promise<void> {
  if (props.copy === undefined) {
    return
  }
  emit('copied', await write(typeof props.copy === 'function' ? props.copy() : props.copy))
}

onMounted(() => {
  if (iconOnly.value && !props.label) {
    warn('<RButton> with no text needs a `label`: nothing else names it.')
  }
})
</script>

<template>
  <button
    v-tooltip="name"
    :type="type"
    :class="classes"
    :aria-label="name"
    :aria-pressed="pressed"
    :aria-busy="loading || undefined"
    :disabled="disabled || loading"
    @click="press"
  >
    <span
      v-if="loading"
      class="spinner"
      aria-hidden="true"
    />
    <IconGlyph
      v-else-if="glyph"
      :icon="glyph"
    />
    <slot />
  </button>
</template>
