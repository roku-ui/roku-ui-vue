# RTime

How long ago something happened, or how soon it will: "5 minutes ago", "yesterday". It
moves on by itself while the page is open, and the full date and time is its tooltip.
Where the exact time is the point (a log, an invoice), write it out in a `<time>`.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RTime } from "@roku-ui/vue";

const now = Date.now();
const minute = 60_000;
const day = 24 * 60 * minute;
</script>

<template>
  <dl class="data-list">
    <dt>Edited</dt>
    <dd><RTime :value="now - 5 * minute" /></dd>
    <dt>Next backup</dt>
    <dd><RTime :value="now + day" /></dd>
    <dt>Created</dt>
    <dd><RTime :value="now - 90 * day" /></dd>
    <dt>In a narrow column</dt>
    <dd><RTime :value="now - 5 * minute" short /></dd>
  </dl>
</template>
```
<!-- demo:end -->

## Notes

- The words come from the browser, in the language of `locale` or of the page
  (`<html lang>`): the library has none of its own.
- Days go by the calendar: at 9 in the morning, 11 last night is "yesterday". After `days`
  days it is the date, with the year when it is not this one.
- All the times on a page share one timer, so a list of a thousand costs one.
- In a page drawn on a server the text may differ from the browser's by a moment or a time
  zone; the element is marked so that Vue does not warn.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `value` (required) | `string \| number \| Date` |  | The moment: a `Date`, milliseconds since 1970, or a string `new Date()` reads (ISO 8601). |
| `short` | `boolean` |  | As few letters as the language allows, for a narrow column: "5m ago". |
| `days` | `number` | `7` | How many days away it is still said in words; further off it is the date. |
| `locale` | `string` |  | Language of the words, e.g. `zh-CN`. Defaults to the page's. |
<!-- api:end -->
