# RSlider

An amount on a scale, or a range on one: a price from and to, the hours a job may run in,
a threshold with its usual values marked under it.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RSlider } from "@roku-ui/vue";
import { ref } from "vue";

const price = ref<[number, number]>([20, 120]);
const temperature = ref(0.7);
const population = ref(3000);
const warmth = ref(-3);
</script>

<template>
  <div class="grid w-72 gap-6">
    <RSlider
      v-model="price"
      label="Price"
      start-label="Lowest price"
      end-label="Highest price"
      :max="200"
      :step="5"
      :format="(value) => `$${value}`"
    />
    <RSlider
      v-model="temperature"
      label="Temperature"
      :max="2"
      :step="0.1"
      :marks="[
        { value: 0, label: '0' },
        { value: 1, label: '1' },
        { value: 2, label: '2' },
      ]"
    />
    <RSlider
      v-model="population"
      label="Population"
      :min="100"
      :max="100_000"
      :step="100"
      scale="log"
      :marks="[
        { value: 100, label: '100' },
        { value: 3000, label: '3k' },
        { value: 100_000, label: '100k' },
      ]"
      :reset-to="3000"
    />
    <RSlider
      v-model="warmth"
      label="Warmth"
      :min="-10"
      :max="10"
      :origin="0"
      :marks="[0]"
      :reset-to="0"
    />
  </div>
</template>
```
<!-- demo:end -->

## Notes

- `v-model` is a number, or a pair `[from, to]` for a range. The two thumbs of a range
  cannot pass each other; name them with `start-label` and `end-label`.
- Values land on multiples of `step` from `min`, and keep as many decimals as `step` has.
- A press on the track moves the nearest thumb there, and the drag goes on from it.
- `change` says that a change is finished: the drag was let go, or the keys came to rest.
  Follow `v-model` to show the value, and do heavy work (a query, a new layout) on `change`.
- `reset-to` is the usual value: a double press, Delete or Backspace puts it back, and a
  drag catches on it. With it, `change` waits half a second after a press that did not
  move, in case a second one follows. A range takes a pair. Give the same value in `marks` so that it shows.
- Holding Shift while dragging goes at a tenth of the speed.
- `scale="log"` is for an amount over several orders of magnitude (1 to 100,000): each
  doubling has the same room. `origin` fills from a value inside the scale, for one that
  goes both ways.
- A finger that moves up or down over a slider scrolls the page and leaves the value.
- `marks` puts ticks on the track; a mark with a `label` is also written under it.
- `format` is how a value is read out by a screen reader: give it the unit.
- For one amount with no marks, a plain `<input class="slider" type="range">` is enough.
  Where the exact figure matters, use `RNumberField`, or put one beside the slider.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the amount is, for a screen reader: "Volume", "Price". |
| `min` | `number` | `0` | The value at the start of the scale. |
| `max` | `number` | `100` | The value at the end of the scale. |
| `step` | `number` | `1` | What a value is a multiple of, from `min`; its decimals are how many the value keeps. |
| `marks` | `readonly (number \| SliderMark)[]` |  | Ticks on the track, with labels under it where they are given: usual values, the default, units. |
| `scale` | `"linear" \| "log"` | `"linear"` | `log` gives every doubling the same room, for an amount that runs over several orders of magnitude: a population, a file size. `min` must be above 0: the scale is linear otherwise. A value still lands on multiples of `step`. |
| `origin` | `number` |  | Where the fill starts, for an amount that goes both ways: 0 on a scale from -10 to 10. It starts at `min` when left out. |
| `resetTo` | `number \| [number, number]` |  | The usual value, which a double press, Delete or Backspace puts back: of a range, a pair as well. A drag catches on it. Mark it with `marks`. |
| `format` | `((value: number) => string)` |  | The value as it is read out: `(value) => \`${value} %\``. |
| `startLabel` | `string` |  | Names the thumb at the start of a range: "Lowest price". Without it, `label` names both. |
| `endLabel` | `string` |  | Names the thumb at the end of a range: "Highest price". |
| `disabled` | `boolean` |  | It cannot be changed now. |
| `v-model` (required) | `number \| [number, number]` |  | The amount, or `[from, to]` for a range. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `change` | `[value: number \| [number, number]]` | A change was finished: the drag was let go, or the keys were at rest for a moment. For work too heavy to do at every step of a drag. |
<!-- api:end -->
