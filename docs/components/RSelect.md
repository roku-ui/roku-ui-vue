# RSelect

Choose one value from a list: a button showing the current value, which opens a list
with the chosen item ticked. Use it instead of a native `<select>`. For up to about four
options that fit in a row, use [`RSegmented`](RSegmented.md).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { SelectOption } from '@roku-ui/vue'
import { RSelect } from '@roku-ui/vue'
import { ref } from 'vue'

type Sort = 'recent' | 'title' | 'plays'

const options: SelectOption<Sort>[] = [
  { value: 'recent', label: 'Recently added' },
  { value: 'title', label: 'Title' },
  { value: 'plays', label: 'Play count', note: 'high to low' },
]
const sort = ref<Sort | null>('recent')
</script>

<template>
  <!-- In a toolbar -->
  <RSelect v-model="sort" :options="options" label="Sort by" icon="i-jannchie-sort-descending" />

  <!-- In a form, as a field -->
  <div class="field w-full">
    <span class="field__label">Sort by</span>
    <RSelect v-model="sort" :options="options" label="Sort by" wide />
  </div>
</template>
```
<!-- demo:end -->

## Notes

- `label` is read by a screen reader; it is not drawn. A visible label is a
  `.field__label` or `.form-row__label` beside it.
- The value type follows the options: `SelectOption<Sort>[]` makes `v-model` a `Sort`.
- `set` marks a value that is a filter in effect (anything but the default), so a
  toolbar shows which filters are on.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `options` (required) | `readonly SelectOption<T>[]` |  | What can be chosen, in order. |
| `label` (required) | `string` |  | What is being chosen, for a screen reader: "Sort by", "Language". |
| `placeholder` | `string` |  | Shown on the button when the value matches no option. |
| `size` | `"sm" \| "md"` | `"md"` | `sm` fits a narrow place: a sidebar, the heading row of a card. |
| `wide` | `boolean` |  | Fills the row and reads like an input: for a form field. |
| `icon` | `string` |  | Icon class shown before the value. |
| `set` | `boolean` |  | The value is a filter in effect: the button takes the fill of a chosen option. |
| `align` | `"start" \| "end"` | `"start"` | Which edge of the button the list lines up with. |
| `disabled` | `boolean` |  | It cannot be opened now. |
| `v-model` (required) | `T \| null` |  | The chosen value. `null` means none is chosen: the placeholder shows. |
<!-- api:end -->
