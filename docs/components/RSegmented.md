# RSegmented

A few exclusive options, one chosen at a time: a view switch, a metric, a time preset.
It is also what this design uses for tabs. More than about four options, or options that
do not fit in a row: use [`RSelect`](RSelect.md).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { SegmentedOption } from '@roku-ui/vue'
import { RSegmented } from '@roku-ui/vue'
import { ref } from 'vue'

type View = 'list' | 'grid' | 'table'
type Range = '7' | '30' | '90'

const views: SegmentedOption<View>[] = [
  { value: 'list', label: 'List', icon: 'i-jannchie-list' },
  { value: 'grid', label: 'Grid', icon: 'i-jannchie-layout-grid' },
  { value: 'table', label: 'Table', icon: 'i-jannchie-table' },
]
const ranges: SegmentedOption<Range>[] = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
]
const view = ref<View | null>('list')
const range = ref<Range | null>('30')
</script>

<template>
  <RSegmented v-model="view" :options="views" label="View" />

  <!-- Beside a label, inside a row of settings -->
  <RSegmented v-model="range" :options="ranges" label="Range" size="sm" />
</template>
```
<!-- demo:end -->

## Notes

- The model may be `null`: no option is chosen (a custom date range that matches no
  preset). Declare the ref as `T | null`.
- The chosen option is a filled block. Nothing in this design is marked as selected by
  an underline.
- For tabs that are links, write the classes by hand: `<nav class="segmented">` with
  `<RouterLink class="segmented__option">` (the active link gets `aria-current="page"`).

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `options` (required) | `readonly SegmentedOption<T>[]` |  | The options, in order. Two to four. |
| `label` (required) | `string` |  | What the group chooses, for a screen reader: "View", "Metric". |
| `size` | `"sm" \| "md"` | `"md"` | `sm` sits beside a label inside a row. |
| `wide` | `boolean` |  | Fills the row, the options sharing its width. |
| `disabled` | `boolean` |  | None of the options can be chosen now. |
| `v-model` (required) | `T \| null` |  | The chosen value. `null` means none is chosen (a custom range that matches no preset). |
<!-- api:end -->
