<script setup lang="ts">
// A mark out of five: a rating to give, or with `readonly` one to show.
// Renders .rating (components.css).
//
// Keyboard follows the ARIA slider: the arrow keys change it by one (by half
// with `half`), Home / End go to none and to the most. Pressing the mark that
// is already given takes it back.
import type { IconSource } from "../utils/icon";
import { computed, ref } from "vue";
import { IconGlyph } from "../utils/icon";

const props = withDefaults(
  defineProps<{
    /** What is rated, for a screen reader: "Your rating". */
    label: string;
    /** How many marks there are. */
    max?: number;
    /** Half marks can be given. A `readonly` rating shows any fraction. */
    half?: boolean;
    /** An icon, a class or a component, drawn for a mark, in place of the star. */
    icon?: IconSource;
    /** Only shows the rating: an average, someone else's. */
    readonly?: boolean;
    /** `sm` fits a row of a list. */
    size?: "sm" | "md" | "lg";
    /** It cannot be changed now. */
    disabled?: boolean;
  }>(),
  {
    max: 5,
    size: "md",
  },
);

/** The marks given, from 0 (none) to `max`. */
const model = defineModel<number>({ required: true });

/** The marks the pointer would give. */
const pointed = ref<number>();
const shown = computed(() => (still.value ? undefined : pointed.value) ?? model.value);
const step = computed(() => (props.half ? 0.5 : 1));
const still = computed(() => props.readonly || props.disabled);

/** How much of a mark is filled, from 0 to 1. */
function filled(index: number): number {
  return Math.min(1, Math.max(0, shown.value - index + 1));
}

function at(event: MouseEvent, index: number): number {
  if (!props.half) {
    return index;
  }
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
  return event.clientX - box.left < box.width / 2 ? index - 0.5 : index;
}

function onMove(event: MouseEvent, index: number): void {
  if (!still.value) {
    pointed.value = at(event, index);
  }
}

function onClick(event: MouseEvent, index: number): void {
  if (still.value) {
    return;
  }
  const value = at(event, index);
  model.value = value === model.value ? 0 : value;
  pointed.value = undefined;
}

function onKeydown(event: KeyboardEvent): void {
  if (still.value || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  const to: Record<string, number> = {
    ArrowRight: model.value + step.value,
    ArrowUp: model.value + step.value,
    ArrowLeft: model.value - step.value,
    ArrowDown: model.value - step.value,
    Home: 0,
    End: props.max,
  };
  const value = to[event.key];
  if (value !== undefined) {
    event.preventDefault();
    pointed.value = undefined;
    model.value = Math.min(props.max, Math.max(0, value));
  }
}
</script>

<template>
  <div
    class="rating"
    :class="{ 'rating--sm': size === 'sm', 'rating--lg': size === 'lg', 'rating--still': still }"
    v-bind="
      readonly
        ? { role: 'img', 'aria-label': `${label}: ${model} / ${max}` }
        : {
            role: 'slider',
            tabindex: disabled ? -1 : 0,
            'aria-label': label,
            'aria-valuemin': 0,
            'aria-valuemax': max,
            'aria-valuenow': model,
            'aria-valuetext': `${model} / ${max}`,
            'aria-disabled': disabled || undefined,
          }
    "
    @keydown="onKeydown"
    @mouseleave="pointed = undefined"
  >
    <span
      v-for="index in max"
      :key="index"
      class="rating__mark"
      :style="{ '--filled': `${filled(index) * 100}%` }"
      @mousemove="onMove($event, index)"
      @click="onClick($event, index)"
    >
      <IconGlyph :icon="icon ?? 'ri ri-star'" />
      <IconGlyph class="rating__fill" :icon="icon ?? 'ri ri-star'" />
    </span>
  </div>
</template>
