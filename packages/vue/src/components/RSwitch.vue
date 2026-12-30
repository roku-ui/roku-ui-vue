<script setup lang="ts">
// On or off, taking effect at once (a setting). For a choice that is submitted
// with a form, use a checkbox. Renders .switch (components.css).
defineProps<{
  /** The accessible name. Leave out only when the switch sits inside a <label> that names it. */
  label?: string;
  /** It cannot be changed now. */
  disabled?: boolean;
}>();

/** Whether it is on. */
const model = defineModel<boolean>({ required: true });
</script>

<template>
  <button
    type="button"
    class="switch"
    role="switch"
    :aria-checked="model"
    :aria-label="label"
    :disabled="disabled"
    @click="model = !model"
  >
    <span class="switch__thumb" />
  </button>
</template>
