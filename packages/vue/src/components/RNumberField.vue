<script setup lang="ts">
// A number typed or stepped: a port, a count, a price. Use it instead of an
// <input type="number">, which changes under the scroll wheel, takes "1e5" and
// hands back a string. For an amount where the exact figure does not matter
// use a .slider. Renders .number-field (components.css).
//
// The value is a number, or `null` while the field is empty. A figure outside
// `min` and `max` is brought back to them when the field is left. Up / Down
// step, with Shift ten steps at a time; Page Up / Page Down do the same.
import { stepDecimals } from "@roku-ui/core";
import { computed, nextTick, ref, watch } from "vue";
import { useControlAttrs } from "../utils/attrs";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** What the number is, for a screen reader: "Port". */
    label: string;
    /** The least it can be. */
    min?: number;
    /** The most it can be. */
    max?: number;
    /** How much a key or a button changes it by; its decimals are how many the value keeps. */
    step?: number;
    /** Shown while the field is empty. */
    placeholder?: string;
    /** What it is counted in, drawn after the figure: "ms", "%". */
    unit?: string;
    /** Names the button that takes a step off. The two buttons show when both are named. */
    decreaseLabel?: string;
    /** Names the button that adds a step. */
    increaseLabel?: string;
    /** `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. */
    size?: "sm" | "md" | "lg";
    /** Nothing can be entered now. */
    disabled?: boolean;
  }>(),
  {
    step: 1,
    size: "md",
  },
);

/** The number; `null` while the field is empty. */
const model = defineModel<number | null>({ required: true });

// `class` and `style` size the box; everything else (name, id, listeners) is for the <input>.
const { box: boxAttrs, control: inputAttrs } = useControlAttrs();

const decimals = computed(() => stepDecimals(props.step));

function written(value: number | null | undefined): string {
  return value === null || value === undefined || Number.isNaN(value) ? "" : String(value);
}

/** What is in the field: the value, or what is being typed. */
const draft = ref(written(model.value));

function read(text: string): number | null | undefined {
  // A comma is the decimal point of many keyboards, and a full-width digit what an input method leaves.
  const plain = text.normalize("NFKC").trim().replace(",", ".");
  if (plain === "") {
    return null;
  }
  return /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(plain) ? Number(plain) : undefined;
}

function inside(value: number): boolean {
  return value >= (props.min ?? -Infinity) && value <= (props.max ?? Infinity);
}

function clamp(value: number): number {
  return Math.min(props.max ?? Infinity, Math.max(props.min ?? -Infinity, value));
}

/** Show the value, unless what stands in the field already says it. */
function follow(): void {
  if (read(draft.value) !== (model.value ?? null)) {
    draft.value = written(model.value);
  }
}
watch(model, follow);

function onInput(event: Event): void {
  draft.value = (event.target as HTMLInputElement).value;
  const value = read(draft.value);
  // Half a figure ("-", or "8" on the way to "8080") is not handed on.
  if (value === null || (value !== undefined && inside(value))) {
    model.value = value;
  }
}

/** The field is left: what stands in it becomes the value, or the value comes back. */
function settle(): void {
  const value = read(draft.value);
  if (value !== undefined) {
    model.value = value === null ? null : clamp(value);
  }
  draft.value = written(model.value);
}

function stepBy(steps: number): void {
  if (props.disabled) {
    return;
  }
  const from = read(draft.value) ?? model.value;
  const to =
    from === null || from === undefined
      ? clamp(props.min ?? 0)
      : clamp(
          Number(
            (from + steps * props.step).toFixed(
              Math.max(decimals.value, written(from).split(".")[1]?.length ?? 0),
            ),
          ),
        );
  model.value = to;
  draft.value = written(to);
  // The parent may have kept another value.
  void nextTick(follow);
}

const keySteps: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };

function onKeydown(event: KeyboardEvent): void {
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  const steps = keySteps[event.key];
  if (steps) {
    event.preventDefault();
    stepBy(event.shiftKey && Math.abs(steps) === 1 ? steps * 10 : steps);
  } else if (event.key === "Enter") {
    settle();
  }
}
</script>

<template>
  <div class="number-field" v-bind="boxAttrs">
    <input
      v-bind="inputAttrs"
      class="input"
      :class="{ 'input--sm': size === 'sm', 'input--lg': size === 'lg' }"
      type="text"
      role="spinbutton"
      :inputmode="decimals > 0 ? 'decimal' : 'numeric'"
      autocomplete="off"
      :value="draft"
      :aria-label="label"
      :aria-valuenow="model ?? undefined"
      :aria-valuemin="min"
      :aria-valuemax="max"
      :aria-valuetext="unit && model !== null ? `${model} ${unit}` : undefined"
      :placeholder="placeholder"
      :disabled="disabled"
      @input="onInput"
      @change="settle"
      @keydown="onKeydown"
    />
    <span v-if="unit" class="number-field__unit" aria-hidden="true">{{ unit }}</span>
    <!-- The keys do this in the field; mousedown.prevent keeps focus in it. -->
    <template v-if="decreaseLabel && increaseLabel">
      <button
        type="button"
        class="number-field__step"
        tabindex="-1"
        :aria-label="decreaseLabel"
        :disabled="disabled || (model !== null && min !== undefined && model <= min)"
        @mousedown.prevent
        @click="stepBy(-1)"
      >
        <span class="ri ri-minus" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="number-field__step"
        tabindex="-1"
        :aria-label="increaseLabel"
        :disabled="disabled || (model !== null && max !== undefined && model >= max)"
        @mousedown.prevent
        @click="stepBy(1)"
      >
        <span class="ri ri-plus" aria-hidden="true" />
      </button>
    </template>
  </div>
</template>
