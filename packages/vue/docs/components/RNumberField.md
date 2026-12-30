# RNumberField

A number typed or stepped: a port, a count, a price. Use it instead of an
`<input type="number">`, which changes under the scroll wheel, takes `1e5`, and hands back
a string. For an amount where the exact figure does not matter use a `.slider`.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RNumberField } from "@roku-ui/vue";
import { ref } from "vue";

const port = ref<number | null>(8080);
const copies = ref<number | null>(1);
const threshold = ref<number | null>(0.5);
const timeout = ref<number | null>(300);
</script>

<template>
  <RNumberField v-model="port" label="Port" :min="1" :max="65535" class="w-24" />
  <RNumberField
    v-model="copies"
    label="Copies"
    :min="1"
    :max="20"
    decrease-label="One fewer"
    increase-label="One more"
    class="w-28"
  />
  <RNumberField v-model="threshold" label="Threshold" :min="0" :max="1" :step="0.05" class="w-24" />
  <RNumberField
    v-model="timeout"
    label="Timeout"
    unit="ms"
    :min="0"
    :step="50"
    decrease-label="Shorter"
    increase-label="Longer"
    class="w-40"
  />
</template>
```
<!-- demo:end -->

## Notes

- `v-model` is a number, or `null` while the field is empty. It follows the typing as long
  as what stands there is a number between `min` and `max`; the rest is settled when the
  field is left: a figure outside is brought back to the bound, and what is no number is
  dropped.
- Up / Down change it by `step`, with Shift by ten steps, as Page Up / Page Down do. The
  decimals of `step` are how many a stepped value keeps; a typed one is kept as typed.
- `decreaseLabel` and `increaseLabel` together add the two buttons. Show them for a number
  that is nudged (copies, a size); leave them out for one that is typed (a port, a price).
- `unit` is drawn after the figure and read out with it. It is not part of the value.
- `class` and `style` go to the box (give it a width: `class="w-24"`); every other
  attribute and every listener goes to the `<input>`.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the number is, for a screen reader: "Port". |
| `min` | `number` |  | The least it can be. |
| `max` | `number` |  | The most it can be. |
| `step` | `number` | `1` | How much a key or a button changes it by; its decimals are how many the value keeps. |
| `placeholder` | `string` |  | Shown while the field is empty. |
| `unit` | `string` |  | What it is counted in, drawn after the figure: "ms", "%". |
| `decreaseLabel` | `string` |  | Names the button that takes a step off. The two buttons show when both are named. |
| `increaseLabel` | `string` |  | Names the button that adds a step. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. |
| `disabled` | `boolean` |  | Nothing can be entered now. |
| `v-model` (required) | `number \| null` |  | The number; `null` while the field is empty. |
<!-- api:end -->
