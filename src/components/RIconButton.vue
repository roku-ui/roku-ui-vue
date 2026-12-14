<script setup lang="ts">
// A square button holding one icon. It has no visible text, so `label` is
// required: it names the button for a screen reader and shows as a tooltip.
// Renders .icon-btn (components.css).
withDefaults(defineProps<{
  /** Icon class, e.g. `i-jannchie-play`. */
  icon: string
  /** What the button does, in the user's language: the accessible name and the tooltip. */
  label: string
  /** `ghost` has no fill until hovered, `filled` is a quiet filled key, `primary` the one light key of a view. */
  tone?: 'ghost' | 'filled' | 'primary'
  /** `sm` inside a row or beside small text, `lg` for a main control. */
  size?: 'sm' | 'md' | 'lg'
  /** A circle instead of a rounded square. */
  round?: boolean
  /** Makes it a toggle: pass its on/off state. Leave out for a plain button. */
  pressed?: boolean
  /** It cannot be pressed now. */
  disabled?: boolean
}>(), {
  tone: 'ghost',
  size: 'md',
  pressed: undefined,
})
</script>

<template>
  <button
    type="button"
    class="icon-btn"
    :class="{
      'icon-btn--sm': size === 'sm',
      'icon-btn--lg': size === 'lg',
      'icon-btn--primary': tone === 'primary',
      'icon-btn--filled': tone === 'filled',
      'icon-btn--round': round,
    }"
    :aria-label="label"
    :aria-pressed="pressed"
    :title="label"
    :disabled="disabled"
  >
    <span
      :class="icon"
      aria-hidden="true"
    />
  </button>
</template>
