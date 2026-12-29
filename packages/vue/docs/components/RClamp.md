# RClamp

A long text cut to a few lines, with a button that shows the rest: a description, a
comment, a note. The button is there only when something is cut.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RClamp } from "@roku-ui/vue";
</script>

<template>
  <RClamp class="w-80" more-label="Show more" less-label="Show less" :lines="2">
    Recorded over three nights in an empty theatre, with one pair of microphones and no edits. The
    second half was played in the dark, after the power went out, and the rain on the roof can be
    heard until the last piece.
  </RClamp>
</template>
```
<!-- demo:end -->

## Notes

- It measures itself again when its width or its text changes.
- Leave `lessLabel` out where nobody closes it again: the button goes once it is open.
- Cut by lines of the text around it: a heading or a picture inside is cut where it
  falls. For one line, use an ellipsis (`truncate`).

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `moreLabel` (required) | `string` |  | Text of the button that shows the rest: "Show more". |
| `lessLabel` | `string` |  | Text of the button that cuts it again: "Show less". Without it the text stays open. |
| `lines` | `number` | `3` | How many lines show. |
| `v-model:open` | `boolean` | `false` | Whether all of it shows. Optional: without it the text keeps its own state. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `default` |  | The text. |
<!-- api:end -->
