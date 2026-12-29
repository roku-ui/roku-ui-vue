# RTimeField

A time of day: when a job runs, the hours a shop is open, the time beside an
`RDatePicker`. Use it instead of an `<input type="time">`, which each browser draws and
steps in its own way.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RDatePicker, RTimeField } from "@roku-ui/vue";
import { ref } from "vue";

const day = ref<string | null>("2026-12-18");
const start = ref<string | null>("09:30");
const opens = ref<string | null>(null);
const lap = ref<string | null>("00:04:32");
</script>

<template>
  <!-- A date and a time, side by side -->
  <span class="flex items-center gap-2">
    <RDatePicker v-model="day" label="Day" />
    <RTimeField v-model="start" label="Start time" class="w-28" />
  </span>
  <RTimeField
    v-model="opens"
    label="Opens at"
    placeholder="Time"
    locale="en-US"
    min="08:00"
    max="20:00"
    :step="15"
    class="w-32"
  />
  <!-- To the second -->
  <RTimeField v-model="lap" label="Lap" seconds class="w-32" />
</template>
```
<!-- demo:end -->

## Notes

- `v-model` is `HH:MM` on a 24-hour clock, or `null` while the field is empty. It is shown
  in the way of `locale` or of the page: `9:30 PM` in `en-US`, `21:30` in `ja`.
- The time can be typed as it comes: `930`, `9:30`, `21.30`, `9:30 pm`, `午後9時`. What
  cannot be read as a time is put back when the field is left.
- The list offers the times every `step` minutes, between `min` and `max`, opened on the
  one nearest the field; a typed time can be any minute. A time outside `min` and `max`
  is brought back to them.
- With `seconds` the value is `HH:MM:SS`, and the seconds are typed after the minutes
  (`9:30:15`, `93015`, `21時5分7秒`). The list still offers whole minutes. Without it,
  seconds that are typed are left out.
- For a date and a time, put an `RDatePicker` and an `RTimeField` side by side, and join
  the two values in the app.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the time is, for a screen reader: "Start time". |
| `placeholder` | `string` |  | Shown while the field is empty. |
| `step` | `number` | `30` | Minutes between the times the list offers; a typed time can be any minute. |
| `min` | `string` |  | The earliest time, `HH:MM` or `HH:MM:SS`. |
| `max` | `string` |  | The latest time, `HH:MM` or `HH:MM:SS`. |
| `seconds` | `boolean` |  | The time is to the second: a lap, the moment in a log. The value is then `HH:MM:SS`, and the seconds are typed after the minutes ("9:30:15", "93015"); the list still offers whole minutes. |
| `locale` | `string` |  | Language the time is written in, e.g. `en-US` for 9:30 PM. Defaults to the page's. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. |
| `disabled` | `boolean` |  | Nothing can be entered now. |
| `v-model` (required) | `string \| null` |  | The time as `HH:MM` (with `seconds`, `HH:MM:SS`), on a 24-hour clock; `null` while the field is empty. |
<!-- api:end -->
