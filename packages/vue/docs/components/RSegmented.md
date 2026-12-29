# RSegmented

A value with a few options, one chosen at a time: list or grid, a metric, a time preset.
More than about four options, or options that do not fit in a row: use
[`RSelect`](RSelect.md).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { SegmentedOption } from "@roku-ui/vue";
import { RSegmented } from "@roku-ui/vue";
import { ref } from "vue";

type View = "list" | "grid" | "table";
type Range = "7" | "30" | "90";

const views: SegmentedOption<View>[] = [
  { value: "list", label: "List", icon: "i-jannchie-list" },
  { value: "grid", label: "Grid", icon: "i-jannchie-layout-grid" },
  { value: "table", label: "Table", icon: "i-jannchie-table" },
];
const ranges: SegmentedOption<Range>[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];
const view = ref<View | null>("list");
const range = ref<Range | null>("30");
</script>

<template>
  <RSegmented v-model="view" :options="views" label="View" />

  <!-- Beside a label, inside a row of settings -->
  <RSegmented v-model="range" :options="ranges" label="Range" size="sm" />
</template>
```
<!-- demo:end -->

## Notes

- Not for tabs. Ask what pressing an option does: it changes a value, and the same content
  is drawn or counted another way (the tracks as a list or as a grid, the plays of 7 or 30
  days), or it leads to content of its own (General, Providers). The second is
  [`RTabs`](RTabs.md).
- The model may be `null`: no option is chosen (a custom date range that matches no
  preset). Declare the ref as `T | null`.
- Five to eight short options that are worth seeing at once go in a grid: `columns`. More,
  or longer ones, are an [`RSelect`](RSelect.md).
- `description` on an option is its tooltip, for a name that does not say what it means.
- The chosen option is a filled block. Nothing in this design is marked as selected by
  an underline.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `options` (required) | `readonly SegmentedOption<T>[]` |  | The options, in order. Two to four, or more with `columns`. |
| `label` (required) | `string` |  | What the group chooses, for a screen reader: "View", "Metric". |
| `size` | `"sm" \| "md"` | `"md"` | `sm` sits beside a label inside a row. |
| `wide` | `boolean` |  | Fills the row, the options sharing its width. |
| `columns` | `number` |  | Sets the options in a grid this many across, sharing the width: for five to eight short ones that are worth seeing at once. |
| `disabled` | `boolean` |  | None of the options can be chosen now. |
| `v-model` (required) | `T \| null` |  | The chosen value. `null` means none is chosen (a custom range that matches no preset). |
<!-- api:end -->
