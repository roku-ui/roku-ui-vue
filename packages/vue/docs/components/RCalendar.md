# RCalendar

A month of days to choose from, standing in the page: one day, several, or a range. For a
date in a form or a filter use [`RDatePicker`](RDatePicker.md), a button that opens this.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { DateRange } from "@roku-ui/vue";
import { RCalendar } from "@roku-ui/vue";
import { ref } from "vue";

const day = ref<string | null>("2026-03-12");
const trip = ref<DateRange | null>({ start: "2026-03-09", end: "2026-03-18" });

function isWeekend(date: string): boolean {
  return [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
}
</script>

<template>
  <div class="panel">
    <RCalendar v-model="day" label="Day" min="2026-01-01" :disabled-date="isWeekend" />
  </div>
  <div class="panel">
    <RCalendar v-model="trip" mode="range" label="Trip" />
  </div>
</template>
```
<!-- demo:end -->

## Notes

- Dates are `YYYY-MM-DD` strings: a day, with no time and no time zone, so a day chosen in
  Tokyo is the same day on the server. Do not pass a `Date`.
- `mode` decides what `v-model` holds: a string (`single`, the default), a list of strings
  in order (`multiple`), or a `{ start, end }` with both ends included (`range`). `null`
  is none. A range changes only once its second end is chosen.
- It takes no text but its `label`: the names of months and weekdays come from the browser,
  in the language of `locale`, or of the page (`<html lang>`). So does the first day of
  the week, unless `weekStart` sets it.
- `min` and `max` bound what can be chosen, and how far the arrows go; `disabledDate`
  rules out days between them.
- The heading opens the months of the year, where the arrows move by a year.
- `unit="month"` chooses whole months, each given as its first day (`2026-03-01`). A range
  ends on the last day of its last month, so it can be used as a range of days as it is.
- `pick` is emitted when a choice is complete. `focus()` on a template ref puts the
  keyboard on the current day.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What is being chosen, for a screen reader: "Due date". |
| `mode` | `M` |  | One day (`single`, the default), several (`multiple`), or a first and a last (`range`). It decides what `v-model` holds. |
| `unit` | `"day" \| "month"` |  | What is chosen: a `day` (the default), or a whole `month`. A month is given as its first day; a range of months ends on the last day of its last. |
| `min` | `string` |  | The first day that can be chosen, `YYYY-MM-DD`. |
| `max` | `string` |  | The last day that can be chosen, `YYYY-MM-DD`. |
| `disabledDate` | `((date: string) => boolean)` |  | Days that cannot be chosen: return true for them. |
| `locale` | `string` |  | Language of the month and weekday names, e.g. `zh-CN`. Defaults to the page's. |
| `weekStart` | `number` |  | First day of the week, from 0, Sunday. Defaults to what is usual where the language is spoken. |
| `v-model` (required) | `CalendarValue<M> \| null` |  | The chosen day as `YYYY-MM-DD`; with `mode="multiple"` a list of them, with `mode="range"` a `{ start, end }`. `null` when none is chosen. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `pick` | `[]` | A choice was completed: a day, or both ends of a range. A picker closes on it. |
<!-- api:end -->
