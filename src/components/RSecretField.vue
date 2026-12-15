<script setup lang="ts">
// A field for a secret the page writes and never reads: an API key, a token,
// the password of a service. What is typed is hidden, and what is already kept
// never comes back to the page: the field only says that there is one. Use it
// instead of an <input type="password">, which a password manager fills with
// the password of the site.
// Renders .secret-field (components.css).
//
// No text of its own: the button that shows what is being typed appears with
// `revealLabel`, the one that removes the kept secret with `clearLabel`.
import { computed, ref, useAttrs, watch } from 'vue'
import { vTooltip } from '../composables/tooltip'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** What the secret is, for a screen reader: "API key". */
  label: string
  /** Shown while the field is empty. With `stored` and none given, a row of dots. */
  placeholder?: string
  /** A secret is kept already. The page does not hold it: this only says so. */
  stored?: boolean
  /** Names the button that shows what is being typed; without it there is none. */
  revealLabel?: string
  /** Names the button that removes the kept secret; without it there is none. */
  clearLabel?: string
  /** `sm` fits a toolbar or the heading row of a card. */
  size?: 'sm' | 'md'
  /** Nothing can be entered now. */
  disabled?: boolean
}>(), {
  size: 'md',
})

const emit = defineEmits<{
  /** The button that removes the kept secret was pressed. */
  clear: []
}>()

/** The secret being entered. Empty means the kept one stays as it is. */
const model = defineModel<string>({ required: true })

const attrs = useAttrs()
const revealed = ref(false)

// `class` and `style` size the box; everything else (name, id) is for the <input>.
const boxAttrs = computed(() => ({ class: attrs.class, style: attrs.style }))
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

const canReveal = computed(() => !!props.revealLabel && model.value !== '')
const canClear = computed(() => !!props.clearLabel && props.stored && model.value === '')

// A secret that was sent or dropped leaves an empty field: the next one starts hidden.
watch(model, (value) => {
  if (value === '') {
    revealed.value = false
  }
})
</script>

<template>
  <div
    class="secret-field"
    v-bind="boxAttrs"
  >
    <!-- The data attributes keep password managers from offering the password of the site. -->
    <input
      v-bind="inputAttrs"
      v-model="model"
      class="input"
      :class="{ 'input--sm': size === 'sm' }"
      :type="revealed ? 'text' : 'password'"
      autocomplete="off"
      autocapitalize="off"
      autocorrect="off"
      spellcheck="false"
      data-1p-ignore
      data-lpignore="true"
      data-bwignore
      data-form-type="other"
      :aria-label="label"
      :placeholder="placeholder ?? (stored ? '••••••••••••' : undefined)"
      :disabled="disabled"
    >
    <!-- mousedown.prevent keeps focus in the field, so typing goes on. -->
    <button
      v-if="canReveal"
      v-tooltip="revealLabel"
      type="button"
      class="secret-field__action"
      :aria-label="revealLabel"
      :aria-pressed="revealed"
      :disabled="disabled"
      @mousedown.prevent
      @click="revealed = !revealed"
    >
      <span
        class="ri"
        :class="revealed ? 'ri-eye-off' : 'ri-eye'"
        aria-hidden="true"
      />
    </button>
    <button
      v-else-if="canClear"
      v-tooltip="clearLabel"
      type="button"
      class="secret-field__action"
      :aria-label="clearLabel"
      :disabled="disabled"
      @click="emit('clear')"
    >
      <span
        class="ri ri-x"
        aria-hidden="true"
      />
    </button>
  </div>
</template>
