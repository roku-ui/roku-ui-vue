# RSlider

An amount on a scale, or a range on one: a price from and to, the hours a job may run in,
a threshold with its usual values marked under it.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RSlider } from '@roku-ui/vue'
import { ref } from 'vue'

const price = ref<[number, number]>([20, 120])
const temperature = ref(0.7)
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
      :format="value => `$${value}`"
    />
    <RSlider
      v-model="temperature"
      label="Temperature"
      :max="2"
      :step="0.1"
      :marks="[{ value: 0, label: '0' }, { value: 1, label: '1' }, { value: 2, label: '2' }]"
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
| `format` | `((value: number) => string)` |  | The value as it is read out: `(value) => \`${value} %\``. |
| `startLabel` | `string` |  | Names the thumb at the start of a range: "Lowest price". Without it, `label` names both. |
| `endLabel` | `string` |  | Names the thumb at the end of a range: "Highest price". |
| `disabled` | `boolean` |  | It cannot be changed now. |
| `v-model` (required) | `number \| [number, number]` |  | The amount, or `[from, to]` for a range. |
<!-- api:end -->
