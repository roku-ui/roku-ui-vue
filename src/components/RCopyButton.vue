<script setup lang="ts">
// A button that copies a text and shows a tick for a moment: on a block of
// code, under a message. Renders .icon-btn (components.css).
import { useCopy } from '../composables/copy'

const props = withDefaults(defineProps<{
  /** What is copied. A function is called at the press, for text that is costly to build. */
  text: string | (() => string)
  /** What the button does, in the user's language: the accessible name and the tooltip. */
  label: string
  /** Said in its place for a moment after copying: "Copied". */
  copiedLabel?: string
  /** `sm` inside a row or under a message. */
  size?: 'sm' | 'md'
}>(), {
  copiedLabel: undefined,
  size: 'sm',
})

const emit = defineEmits<{
  /** After the press: whether the text reached the clipboard. */
  copy: [ok: boolean]
}>()

const { copied, copy } = useCopy()

async function press(): Promise<void> {
  emit('copy', await copy(typeof props.text === 'function' ? props.text() : props.text))
}
</script>

<template>
  <button
    type="button"
    class="icon-btn"
    :class="{ 'icon-btn--sm': size === 'sm' }"
    :aria-label="copied && copiedLabel ? copiedLabel : label"
    :title="copied && copiedLabel ? copiedLabel : label"
    @click="press"
  >
    <span
      class="ri"
      :class="copied ? 'ri-check' : 'ri-copy'"
      aria-hidden="true"
    />
  </button>
</template>
