# RDatePicker

A date in a form or a filter: a button showing the chosen day, which opens a calendar
against it. With `mode` it takes several days or a range. Use it instead of an
`<input type="date">`, whose calendar is drawn by the system and ignores the design.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { DateRange } from '@roku-ui/vue'
import { RDatePicker } from '@roku-ui/vue'
import { ref } from 'vue'

const due = ref<string | null>('2026-03-12')
const period = ref<DateRange | null>(null)
const holidays = ref<string[] | null>([])
</script>

<template>
  <!-- In a form -->
  <div class="field w-64">
    <span class="field__label">Due date</span>
    <RDatePicker v-model="due" label="Due date" placeholder="None" clear-label="Clear" wide />
  </div>
  <!-- A range, in a toolbar -->
  <RDatePicker v-model="period" mode="range" label="Period" placeholder="Any time" clear-label="Any time" />
  <!-- Several days -->
  <RDatePicker v-model="holidays" mode="multiple" label="Days off" placeholder="Days off" size="sm" />
</template>
```
<!-- demo:end -->

## Notes

- Dates are `YYYY-MM-DD` strings, and `mode` decides what `v-model` holds, as on
  [`RCalendar`](RCalendar.md): a string, a list, or a `{ start, end }`; `null` is none.
- The button writes the date out in the language of `locale`, or of the page
  (`<html lang>`): `Mar 12, 2026`, `2026年3月12日`.
- Choosing closes it and gives focus back to the button; with `mode="multiple"` it stays
  open, since the days are chosen one after another.
- `clearLabel` puts a button that empties the choice under the calendar. Without it a date
  can be changed but not removed: leave it out when the field is required.
- `class` and `style` go to the box; every other attribute (`id`, `aria-invalid`) and every
  listener goes to the button, as on `RSelect`.
- For a date with a time, put an `<input class="input" type="time">` beside it.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What is being chosen, for a screen reader: "Due date". |
| `mode` | `M` |  | One day (`single`, the default), several (`multiple`), or a first and a last (`range`). It decides what `v-model` holds. |
| `placeholder` | `string` |  | Shown on the button while nothing is chosen. |
| `min` | `string` |  | The first day that can be chosen, `YYYY-MM-DD`. |
| `max` | `string` |  | The last day that can be chosen, `YYYY-MM-DD`. |
| `disabledDate` | `((date: string) => boolean)` |  | Days that cannot be chosen: return true for them. |
| `locale` | `string` |  | Language of the dates, e.g. `zh-CN`. Defaults to the page's. |
| `weekStart` | `number` |  | First day of the week, from 0, Sunday. Defaults to what is usual where the language is spoken. |
| `clearLabel` | `string` |  | Text of the button under the calendar that empties the choice; without it there is none. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` fits a narrow place: a sidebar, the heading row of a card; `lg` a form that stands alone. |
| `wide` | `boolean` |  | Fills the row and reads like an input: for a form field. |
| `align` | `"start" \| "end"` | `"start"` | Which edge of the button the calendar lines up with. |
| `disabled` | `boolean` |  | It cannot be opened now. |
| `v-model` (required) | `CalendarValue<M> \| null` |  | The chosen day as `YYYY-MM-DD`; with `mode="multiple"` a list of them, with `mode="range"` a `{ start, end }`. `null` when none is chosen. |
<!-- api:end -->
