<script setup lang="ts">
// An amount on a scale, or a range on one: a price from and to, the hours a
// job may run in, a threshold with the values it usually takes marked under
// it. For one amount with no marks, a plain .slider is enough. Where the exact
// figure matters, use <RNumberField>. Renders .scale (components.css).
//
// `v-model` is a number, or a pair `[from, to]` for a range, which draws two
// thumbs that cannot pass each other. A press on the track moves the nearest
// thumb there; holding Shift, the drag goes at a tenth of the speed. Each thumb
// is an ARIA slider: the arrow keys move it a step, with Shift ten steps, Page
// Up / Page Down a tenth of the scale, Home / End to the ends. With `resetTo`,
// a double press, Delete or Backspace puts the usual value back.
//
// A finger that moves up or down scrolls the page: the value follows only one
// that moves along the track, or that lifts where it came down.
import type { SliderMark, SliderValue } from "@roku-ui/core";
import { createSlider, sliderProblems, sliderView } from "@roku-ui/core";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, warn, watch } from "vue";

export type { SliderMark } from "@roku-ui/core";

const props = withDefaults(
  defineProps<{
    /** What the amount is, for a screen reader: "Volume", "Price". */
    label: string;
    /** The value at the start of the scale. */
    min?: number;
    /** The value at the end of the scale. */
    max?: number;
    /** What a value is a multiple of, from `min`; its decimals are how many the value keeps. */
    step?: number;
    /** Ticks on the track, with labels under it where they are given: usual values, the default, units. */
    marks?: readonly (number | SliderMark)[];
    /** `log` gives every doubling the same room, for an amount that runs over several orders of magnitude: a population, a file size. `min` must be above 0: the scale is linear otherwise. A value still lands on multiples of `step`. */
    scale?: "linear" | "log";
    /** Where the fill starts, for an amount that goes both ways: 0 on a scale from -10 to 10. It starts at `min` when left out. */
    origin?: number;
    /** The usual value, which a double press, Delete or Backspace puts back: of a range, a pair as well. A drag catches on it. Mark it with `marks`. */
    resetTo?: number | [number, number];
    /** The value as it is read out: `(value) => \`${value} %\``. */
    format?: (value: number) => string;
    /** Names the thumb at the start of a range: "Lowest price". Without it, `label` names both. */
    startLabel?: string;
    /** Names the thumb at the end of a range: "Highest price". */
    endLabel?: string;
    /** It cannot be changed now. */
    disabled?: boolean;
  }>(),
  {
    min: 0,
    max: 100,
    step: 1,
    scale: "linear",
  },
);

const emit = defineEmits<{
  /** A change was finished: the drag was let go, or the keys were at rest for a moment. For work too heavy to do at every step of a drag. */
  change: [value: number | [number, number]];
}>();

/** The amount, or `[from, to]` for a range. */
const model = defineModel<number | [number, number]>({ required: true });

const track = ref<HTMLElement>();
const thumbs = ref<HTMLElement[]>([]);

const slider = createSlider({
  options: () => props,
  value: () => model.value,
  track: () => track.value,
  thumb: (index) => thumbs.value[index],
  onValueChange: (value) => (model.value = value),
  onValueCommit: (value: SliderValue) => emit("change", value),
  afterRender: (then) => void nextTick(then),
});
watch(model, (value) => slider.sync(value), { flush: "sync" });
onMounted(() => {
  for (const problem of sliderProblems("RSlider", props, model.value)) {
    warn(problem);
  }
});
onBeforeUnmount(slider.destroy);

const view = computed(() => sliderView(props, model.value));
/** The marks written under the track. */
const labelled = computed(() => view.value.ticks.filter((tick) => tick.label));
</script>

<template>
  <div class="scale" :aria-disabled="disabled || undefined">
    <div
      ref="track"
      class="scale__track"
      @pointerdown="slider.onPointerdown"
      @pointermove="slider.onPointermove"
      @pointerup="slider.onPointerup"
      @pointercancel="slider.onPointercancel"
      @dblclick="slider.reset"
    >
      <span class="scale__fill" :style="view.fill" />
      <span
        v-for="tick in view.ticks"
        :key="tick.value"
        class="scale__tick"
        :style="{ left: tick.at }"
        aria-hidden="true"
      />
      <span
        v-for="(thumb, index) in view.thumbs"
        :key="index"
        ref="thumbs"
        class="scale__thumb"
        role="slider"
        :tabindex="disabled ? -1 : 0"
        :style="{ left: thumb.at }"
        :aria-label="thumb.label"
        :aria-valuemin="thumb.min"
        :aria-valuemax="thumb.max"
        :aria-valuenow="thumb.value"
        :aria-valuetext="thumb.text"
        :aria-disabled="disabled || undefined"
        @keydown="slider.onKeydown($event, index)"
      />
    </div>
    <div v-if="labelled.length > 0" class="scale__marks" aria-hidden="true">
      <span
        v-for="tick in labelled"
        :key="tick.value"
        class="scale__mark"
        :style="{ left: tick.at }"
        >{{ tick.label }}</span
      >
    </div>
  </div>
</template>
