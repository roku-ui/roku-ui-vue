<script setup lang="ts">
// An amount on a scale, or a range on one: a price from and to, the hours a
// job may run in, a threshold with the values it usually takes marked under
// it. For one amount with no marks, a plain .slider is enough. Where the exact
// figure matters, use <RNumberField>. Renders .scale (components.css).
//
// `v-model` is a number, or a pair `[from, to]` for a range, which draws two
// thumbs that cannot pass each other. A press on the track moves the nearest
// thumb there. Each thumb is an ARIA slider: the arrow keys move it a step,
// Page Up / Page Down a tenth of the scale, Home / End to the ends.
import { computed, ref } from 'vue'
import { stepDecimals } from '../utils/numbers'

export interface SliderMark {
  value: number
  /** Written under the mark; without it the mark is only a tick. */
  label?: string
}

const props = withDefaults(defineProps<{
  /** What the amount is, for a screen reader: "Volume", "Price". */
  label: string
  /** The value at the start of the scale. */
  min?: number
  /** The value at the end of the scale. */
  max?: number
  /** What a value is a multiple of, from `min`; its decimals are how many the value keeps. */
  step?: number
  /** Ticks on the track, with labels under it where they are given: usual values, the default, units. */
  marks?: readonly (number | SliderMark)[]
  /** The value as it is read out: `(value) => \`${value} %\``. */
  format?: (value: number) => string
  /** Names the thumb at the start of a range: "Lowest price". Without it, `label` names both. */
  startLabel?: string
  /** Names the thumb at the end of a range: "Highest price". */
  endLabel?: string
  /** It cannot be changed now. */
  disabled?: boolean
}>(), {
  min: 0,
  max: 100,
  step: 1,
})

/** The amount, or `[from, to]` for a range. */
const model = defineModel<number | [number, number]>({ required: true })

const track = ref<HTMLElement>()
const thumbs = ref<HTMLElement[]>([])
/** The thumb a press on the track is moving. */
const held = ref<number>()

const range = computed(() => Array.isArray(model.value))
const values = computed<number[]>(() => Array.isArray(model.value) ? [...model.value] : [model.value])

const decimals = computed(() => stepDecimals(props.step))

function share(value: number): number {
  const span = props.max - props.min
  return span <= 0 ? 0 : Math.min(1, Math.max(0, (value - props.min) / span)) * 100
}

/** The nearest value a step lands on, between the bounds. */
function snap(value: number): number {
  const steps = Math.round((value - props.min) / props.step)
  const snapped = Number((props.min + steps * props.step).toFixed(decimals.value))
  return Math.min(props.max, Math.max(props.min, snapped))
}

/** How far thumb `index` may go: not past the other one. */
function bounds(index: number): [number, number] {
  if (!range.value) {
    return [props.min, props.max]
  }
  return index === 0 ? [props.min, values.value[1]!] : [values.value[0]!, props.max]
}

function set(index: number, value: number): void {
  const [low, high] = bounds(index)
  const next = Math.min(high, Math.max(low, snap(value)))
  if (!range.value) {
    if (next !== model.value) {
      model.value = next
    }
    return
  }
  const pair = [...values.value] as [number, number]
  if (pair[index] !== next) {
    pair[index] = next
    model.value = pair
  }
}

const fill = computed(() => {
  const [from, to] = range.value ? values.value : [props.min, values.value[0]!]
  return { left: `${share(from!)}%`, right: `${100 - share(to!)}%` }
})

const ticks = computed(() => (props.marks ?? [])
  .map(mark => typeof mark === 'number' ? { value: mark } : mark)
  .filter(mark => mark.value >= props.min && mark.value <= props.max)
  .map(mark => ({ ...mark, at: `${share(mark.value)}%` })))

/** The marks written under the track. */
const labelled = computed(() => ticks.value.filter(tick => tick.label))

function thumbLabel(index: number): string {
  if (!range.value) {
    return props.label
  }
  return (index === 0 ? props.startLabel : props.endLabel) ?? props.label
}

function valueAt(event: PointerEvent): number {
  const box = track.value!.getBoundingClientRect()
  const ratio = box.width === 0 ? 0 : Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
  return props.min + ratio * (props.max - props.min)
}

function onPointerdown(event: PointerEvent): void {
  if (props.disabled || event.button !== 0) {
    return
  }
  event.preventDefault()
  const value = valueAt(event)
  // The nearest thumb; where the two stand together, the one on the side pressed.
  let index = 0
  if (range.value) {
    const [from, to] = values.value as [number, number]
    index = Math.abs(value - from) < Math.abs(value - to) || (from === to && value < from) ? 0 : 1
  }
  held.value = index
  set(index, value)
  thumbs.value[index]?.focus()
  track.value!.setPointerCapture?.(event.pointerId)
}

function onPointermove(event: PointerEvent): void {
  if (held.value !== undefined) {
    set(held.value, valueAt(event))
  }
}

function onPointerup(event: PointerEvent): void {
  held.value = undefined
  track.value?.releasePointerCapture?.(event.pointerId)
}

function onKeydown(event: KeyboardEvent, index: number): void {
  if (props.disabled || event.altKey || event.ctrlKey || event.metaKey) {
    return
  }
  const value = values.value[index]!
  const big = Math.max(props.step, snap(props.min + (props.max - props.min) / 10) - props.min)
  const to: Record<string, number> = {
    ArrowRight: value + props.step,
    ArrowUp: value + props.step,
    ArrowLeft: value - props.step,
    ArrowDown: value - props.step,
    PageUp: value + big,
    PageDown: value - big,
    Home: props.min,
    End: props.max,
  }
  if (to[event.key] !== undefined) {
    event.preventDefault()
    set(index, to[event.key]!)
  }
}
</script>

<template>
  <div
    class="scale"
    :aria-disabled="disabled || undefined"
  >
    <div
      ref="track"
      class="scale__track"
      @pointerdown="onPointerdown"
      @pointermove="onPointermove"
      @pointerup="onPointerup"
      @pointercancel="onPointerup"
    >
      <span
        class="scale__fill"
        :style="fill"
      />
      <span
        v-for="tick in ticks"
        :key="tick.value"
        class="scale__tick"
        :style="{ left: tick.at }"
        aria-hidden="true"
      />
      <span
        v-for="(value, index) in values"
        :key="index"
        ref="thumbs"
        class="scale__thumb"
        role="slider"
        :tabindex="disabled ? -1 : 0"
        :style="{ left: `${share(value)}%` }"
        :aria-label="thumbLabel(index)"
        :aria-valuemin="bounds(index)[0]"
        :aria-valuemax="bounds(index)[1]"
        :aria-valuenow="value"
        :aria-valuetext="format?.(value)"
        :aria-disabled="disabled || undefined"
        @keydown="onKeydown($event, index)"
      />
    </div>
    <div
      v-if="labelled.length > 0"
      class="scale__marks"
      aria-hidden="true"
    >
      <span
        v-for="tick in labelled"
        :key="tick.value"
        class="scale__mark"
        :style="{ left: tick.at }"
      >{{ tick.label }}</span>
    </div>
  </div>
</template>
