# RRating

A mark out of five: a rating to give, or with `readonly` one to show.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RRating } from "@roku-ui/vue";
import { ref } from "vue";

const mine = ref(3);
const exact = ref(3.5);
</script>

<template>
  <RRating v-model="mine" label="Your rating" />
  <RRating v-model="exact" label="Your rating" half size="lg" />
  <!-- Someone else's, in a row -->
  <span class="flex items-center gap-2">
    <RRating :model-value="4.3" label="Average rating" readonly size="sm" />
    <span class="num text-text-2">4.3</span>
  </span>
</template>
```
<!-- demo:end -->

## Notes

- `v-model` goes from 0, none, to `max`. Pressing the mark already given takes it back.
- With `half`, the left half of a mark gives a half. A `readonly` rating draws any fraction:
  pass an average as it is, and write the figure beside it.
- `icon` takes the place of the star; give it a filled icon, since the empty marks are the
  same shape in a quieter colour.
- For a thing that is only liked or not, use an `RButton` with `pressed`.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What is rated, for a screen reader: "Your rating". |
| `max` | `number` | `5` | How many marks there are. |
| `half` | `boolean` |  | Half marks can be given. A `readonly` rating shows any fraction. |
| `icon` | `IconSource` |  | An icon, a class or a component, drawn for a mark, in place of the star. |
| `readonly` | `boolean` |  | Only shows the rating: an average, someone else's. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` fits a row of a list. |
| `disabled` | `boolean` |  | It cannot be changed now. |
| `v-model` (required) | `number` |  | The marks given, from 0 (none) to `max`. |
<!-- api:end -->
