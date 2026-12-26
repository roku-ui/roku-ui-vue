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
import { computed, nextTick, onBeforeUnmount, onMounted, ref, warn, watch } from 'vue'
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
  /** `log` gives every doubling the same room, for an amount that runs over several orders of magnitude: a population, a file size. `min` must be above 0: the scale is linear otherwise. A value still lands on multiples of `step`. */
  scale?: 'linear' | 'log'
  /** Where the fill starts, for an amount that goes both ways: 0 on a scale from -10 to 10. It starts at `min` when left out. */
  origin?: number
  /** The usual value, which a double press, Delete or Backspace puts back: of a range, a pair as well. A drag catches on it. Mark it with `marks`. */
  resetTo?: number | [number, number]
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
  scale: 'linear',
})

const emit = defineEmits<{
  /** A change was finished: the drag was let go, or the keys were at rest for a moment. For work too heavy to do at every step of a drag. */
  change: [value: number | [number, number]]
}>()

/** The amount, or `[from, to]` for a range. */
const model = defineModel<number | [number, number]>({ required: true })

const track = ref<HTMLElement>()
const thumbs = ref<HTMLElement[]>([])
/** The thumb a press on the track is moving. */
const held = ref<number>()
/** Where the held thumb is, as a share of the track: finer than a step, so that a slow drag adds up. */
let at = 0
let lastX = 0
/** Where the press came down and what the value was: a press that has not moved may be the first of two. */
let press = { x: 0, value: model.value, moved: false }
/** A finger that came down and has not said yet whether it drags or scrolls. */
let finger: { id: number, x: number, y: number } | undefined
/** The value the last `change` left, or the one a drag started from. */
let settled = model.value
/** The value last given out. The model itself says so only after the parent has rendered. */
let latest = model.value
watch(model, value => latest = value, { flush: 'sync' })
let restTimer: ReturnType<typeof setTimeout> | undefined
/** A change has started and `change` has not told of it yet. */
let changing = false

const range = computed(() => Array.isArray(model.value))
const values = computed<number[]>(() => Array.isArray(model.value) ? [...model.value] : [model.value])

/** A logarithm needs a scale that starts above 0. */
const log = computed(() => props.scale === 'log' && props.min > 0)
/** `resetTo`, where it has the shape of the value. */
const usual = computed(() => Array.isArray(props.resetTo) === range.value ? props.resetTo : undefined)

onMounted(() => {
  if (props.scale === 'log' && !log.value) {
    warn('<RSlider scale="log"> needs a `min` above 0: the scale is linear without it.')
  }
  if (props.resetTo !== undefined && usual.value === undefined) {
    warn('<RSlider> needs a `resetTo` of the shape of its value: a number, or a pair for a range.')
  }
})

const decimals = computed(() => stepDecimals(props.step))

/** Where a value is on the track, from 0 to 1. */
function place(value: number): number {
  const { min, max } = props
  const share = log.value ? Math.log(value / min) / Math.log(max / min) : (value - min) / (max - min)
  return Number.isFinite(share) ? clamp(share) : 0
}

/** The value at a place on the track. */
function valueOf(share: number): number {
  const { min, max } = props
  return log.value ? min * (max / min) ** share : min + share * (max - min)
}

/** Where a value is on the track, as a CSS length. */
function percent(value: number): string {
  return `${place(value) * 100}%`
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

function give(value: number | [number, number]): void {
  if (String(value) !== String(latest)) {
    latest = value
    model.value = value
    // The parent may have kept its own value: a limit, a refusal.
    void nextTick(() => latest = model.value)
  }
}

function set(index: number, value: number): void {
  const [low, high] = bounds(index)
  const next = Math.min(high, Math.max(low, snap(value)))
  if (range.value) {
    const pair = [...values.value] as [number, number]
    pair[index] = next
    give(pair)
  }
  else {
    give(next)
  }
}

const fill = computed(() => {
  const [from, to] = range.value
    ? values.value.map(place)
    : [place(props.origin ?? props.min), place(values.value[0]!)].toSorted((a, b) => a - b)
  return { left: `${from! * 100}%`, right: `${100 - to! * 100}%` }
})

const ticks = computed(() => (props.marks ?? [])
  .map(mark => typeof mark === 'number' ? { value: mark } : mark)
  .filter(mark => mark.value >= props.min && mark.value <= props.max)
  .map(mark => ({ ...mark, at: percent(mark.value) })))

/** The marks written under the track. */
const labelled = computed(() => ticks.value.filter(tick => tick.label))

function thumbLabel(index: number): string {
  if (!range.value) {
    return props.label
  }
  return (index === 0 ? props.startLabel : props.endLabel) ?? props.label
}

/** Notes where a change starts. Close after the keys or another press, it is part of the same change. */
function begin(): void {
  if (!changing) {
    changing = true
    settled = latest
  }
  clearTimeout(restTimer)
  restTimer = undefined
}

/** Says that a change is finished, unless it came back to where it was. */
function finish(): void {
  clearTimeout(restTimer)
  restTimer = undefined
  if (changing) {
    changing = false
    if (String(settled) !== String(latest)) {
      emit('change', latest)
    }
  }
}

/** Finishes a change once the parent has taken the value or not. What the keys do during a drag is part of the drag. */
function settle(): void {
  void nextTick(() => {
    if (held.value === undefined) {
      finish()
    }
  })
}

/** Says so once nothing follows for a moment: a held key is one change, and so are the two presses that reset. */
function settleSoon(delay: number): void {
  clearTimeout(restTimer)
  restTimer = setTimeout(settle, delay)
}

onBeforeUnmount(finish)

function reset(): void {
  if (props.disabled || usual.value === undefined) {
    return
  }
  begin()
  give(Array.isArray(usual.value) ? [...usual.value] : usual.value)
  settle()
}

function clamp(share: number): number {
  return Math.min(1, Math.max(0, share))
}

function shareAt(x: number): number {
  const box = track.value!.getBoundingClientRect()
  return box.width === 0 ? 0 : (x - box.left) / box.width
}

/** How near the usual value a drag is caught: less than a step, or a pixel where steps are finer, so that the values beside it can still be reached. */
function reach(value: number): number {
  const beside = value + props.step <= props.max ? value + props.step : value - props.step
  const pixel = 1 / (track.value!.getBoundingClientRect().width || 1)
  return Math.min(0.012, 0.75 * Math.max(Math.abs(place(beside) - place(value)), pixel))
}

/** Moves the held thumb to `at`, caught by the usual value when it is close and the drag is not a fine one. */
function follow(fine: boolean): void {
  const index = held.value!
  const target = Array.isArray(usual.value) ? usual.value[index] : usual.value
  const caught = !fine && target !== undefined && Math.abs(place(target) - at) < reach(target)
  set(index, caught ? target : valueOf(clamp(at)))
}

/** Takes the thumb nearest to `x`; where the two of a range stand together, the one on the side pressed. */
function grab(event: PointerEvent, x: number): void {
  begin()
  press = { x, value: latest, moved: false }
  lastX = x
  // Picked up by the thumb, it stays where it is until the pointer moves.
  const picked = !range.value && thumbs.value[0]?.contains(event.target as Node)
  at = picked ? place(values.value[0]!) : clamp(shareAt(x))
  let index = 0
  if (range.value) {
    const [from, to] = values.value.map(place) as [number, number]
    index = Math.abs(at - from) < Math.abs(at - to) || (from === to && at < from) ? 0 : 1
  }
  held.value = index
  thumbs.value[index]?.focus({ preventScroll: true })
  track.value!.setPointerCapture?.(event.pointerId)
  if (!picked) {
    follow(event.shiftKey)
  }
}

function onPointerdown(event: PointerEvent): void {
  if (props.disabled || event.button !== 0) {
    return
  }
  if (event.pointerType === 'touch') {
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY }
    return
  }
  event.preventDefault()
  grab(event, event.clientX)
}

function onPointermove(event: PointerEvent): void {
  if (finger?.id === event.pointerId) {
    const across = Math.abs(event.clientX - finger.x)
    if (across < 6 || across <= Math.abs(event.clientY - finger.y)) {
      return
    }
    const { x } = finger
    finger = undefined
    grab(event, x)
  }
  if (held.value === undefined || event.clientX === lastX) {
    return
  }
  press.moved ||= Math.abs(event.clientX - press.x) > 3
  const width = track.value!.getBoundingClientRect().width
  const moved = width === 0 ? 0 : (event.clientX - lastX) / width
  // A fine drag starts from where the thumb is, not from how far past the end the pointer went.
  at = event.shiftKey ? clamp(at) + moved * 0.1 : at + moved
  lastX = event.clientX
  follow(event.shiftKey)
}

function onPointerup(event: PointerEvent): void {
  if (finger?.id === event.pointerId) {
    const { x } = finger
    finger = undefined
    grab(event, x)
  }
  if (held.value === undefined) {
    return
  }
  held.value = undefined
  track.value?.releasePointerCapture?.(event.pointerId)
  if (press.moved || usual.value === undefined) {
    settle()
  }
  else {
    // As long as a second press can still make it a double one.
    settleSoon(500)
  }
}

/** The browser took the gesture for its own: the value goes back to where the drag found it. */
function onPointercancel(): void {
  finger = undefined
  if (held.value !== undefined) {
    held.value = undefined
    give(press.value)
    settle()
  }
}

function onKeydown(event: KeyboardEvent, index: number): void {
  if (props.disabled || event.altKey || event.ctrlKey || event.metaKey) {
    return
  }
  if (event.key === 'Delete' || event.key === 'Backspace') {
    if (usual.value !== undefined) {
      event.preventDefault()
      reset()
    }
    return
  }
  const value = values.value[index]!
  /** The value `by` steps on, or on a log scale hundredths of the track; always at least a step away. */
  const stepped = (by: number): number => {
    const step = by * props.step
    if (!log.value) {
      return value + step
    }
    const next = valueOf(place(value) + by / 100)
    return Math.abs(next - value) < props.step ? value + Math.sign(by) * props.step : next
  }
  const small = event.shiftKey ? 10 : 1
  const big = log.value ? 10 : Math.max(1, Math.round((props.max - props.min) / props.step / 10))
  const to: Record<string, number> = {
    ArrowRight: stepped(small),
    ArrowUp: stepped(small),
    ArrowLeft: stepped(-small),
    ArrowDown: stepped(-small),
    PageUp: stepped(big),
    PageDown: stepped(-big),
    Home: props.min,
    End: props.max,
  }
  if (to[event.key] !== undefined) {
    event.preventDefault()
    begin()
    set(index, to[event.key]!)
    settleSoon(350)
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
      @pointercancel="onPointercancel"
      @dblclick="reset"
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
        :style="{ left: percent(value) }"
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
