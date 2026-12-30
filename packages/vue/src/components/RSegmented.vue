<script setup lang="ts" generic="T extends string | number">
// A value with a few options, one chosen at a time: list or grid, a metric, a
// time preset. It changes how the same content is drawn or counted, or fills a
// field of a form. Where each option leads to content of its own, use <RTabs>.
// Renders .segmented (components.css).
//
// Keyboard follows the WAI-ARIA radio group: the group is one Tab stop (the
// chosen option, or the first), the arrow keys move and choose, Home / End go
// to the ends.
import type { IconSource } from "../utils/icon";
import { nextEnabled } from "@roku-ui/core";
import { computed, ref } from "vue";
import { vTooltip } from "../composables/tooltip";
import { IconGlyph } from "../utils/icon";

export interface SegmentedOption<V extends string | number = string> {
  value: V;
  label: string;
  /** An icon: a class, e.g. `i-jannchie-list`, or a component. */
  icon?: IconSource;
  /** It cannot be chosen now, while the others can. */
  disabled?: boolean;
  /** What choosing it means, as its tooltip: for a name that does not say it. */
  description?: string;
  /** On a narrow screen only the icon shows; the label still names the option. */
  compact?: boolean;
  /** Only the icon shows at any width; the label names the option and is its tooltip. */
  iconOnly?: boolean;
}

const props = withDefaults(
  defineProps<{
    /** The options, in order. Two to four, or more with `columns`. */
    options: readonly SegmentedOption<T>[];
    /** What the group chooses, for a screen reader: "View", "Metric". */
    label: string;
    /** `sm` sits beside a label inside a row. */
    size?: "sm" | "md";
    /** Fills the row, the options sharing its width. */
    wide?: boolean;
    /** Sets the options in a grid this many across, sharing the width: for five to eight short ones that are worth seeing at once. */
    columns?: number;
    /** None of the options can be chosen now. */
    disabled?: boolean;
  }>(),
  {
    size: "md",
  },
);

/** The chosen value. `null` means none is chosen (a custom range that matches no preset). */
const model = defineModel<T | null>({ required: true });

const buttons = ref<HTMLButtonElement[]>([]);

const tabStop = computed(() => {
  const chosen = props.options.findIndex(
    (option) => option.value === model.value && !option.disabled,
  );
  return chosen === -1 ? Math.max(0, nextEnabled(props.options, -1, 1)) : chosen;
});

function pick(index: number): void {
  const option = props.options[index];
  if (!option || option.disabled) {
    return;
  }
  model.value = option.value;
  buttons.value[index]?.focus();
}

function onKeydown(event: KeyboardEvent, index: number): void {
  // Alt with an arrow goes back in the browser.
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  let next: number;
  switch (event.key) {
    case "ArrowLeft":
    case "ArrowUp": {
      next = nextEnabled(props.options, index, -1);
      break;
    }
    case "ArrowRight":
    case "ArrowDown": {
      next = nextEnabled(props.options, index, 1);
      break;
    }
    case "Home": {
      next = nextEnabled(props.options, -1, 1);
      break;
    }
    case "End": {
      next = nextEnabled(props.options, 0, -1);
      break;
    }
    default: {
      return;
    }
  }
  event.preventDefault();
  pick(next);
}
</script>

<template>
  <div
    role="radiogroup"
    :aria-label="label"
    class="segmented"
    :class="{ 'segmented--sm': size === 'sm', 'segmented--wide': wide, 'segmented--grid': columns }"
    :style="columns ? { '--columns': columns } : undefined"
  >
    <button
      v-for="(option, index) in options"
      :key="option.value"
      ref="buttons"
      v-tooltip="
        option.description ?? (option.compact || option.iconOnly ? option.label : undefined)
      "
      type="button"
      role="radio"
      class="segmented__option"
      :class="{ 'is-active': model === option.value, 'segmented__option--icon': option.iconOnly }"
      :aria-checked="model === option.value"
      :aria-label="option.compact || option.iconOnly ? option.label : undefined"
      :tabindex="index === tabStop ? 0 : -1"
      :disabled="disabled || option.disabled"
      @click="pick(index)"
      @keydown="onKeydown($event, index)"
    >
      <IconGlyph v-if="option.icon" class="segmented__icon" :icon="option.icon" />
      <span v-if="!option.iconOnly" :class="{ 'segmented__label--wide': option.compact }">{{
        option.label
      }}</span>
    </button>
  </div>
</template>
