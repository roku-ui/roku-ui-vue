# RPopover

A box that opens against a button and holds anything: a few settings, a filter form, a
date picker. Focus moves into it; a press outside or Esc closes it and focus returns to
the button.

For a list of actions use [`useMenu`](../composables.md#usemenu); for choosing one value
use [`RSelect`](RSelect.md).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RButton, RPopover, RSwitch } from '@roku-ui/vue'
import { ref } from 'vue'

const artist = ref('')
const onlyLiked = ref(false)
</script>

<template>
  <RPopover label="Filters">
    <template #trigger="{ toggle, attrs }">
      <RButton icon="i-jannchie-filter" v-bind="attrs" @click="toggle">
        Filters
      </RButton>
    </template>
    <template #default="{ close }">
      <div class="grid w-64 gap-3 p-3">
        <label class="field">
          <span class="field__label">Artist</span>
          <input v-model="artist" class="input" placeholder="Any">
        </label>
        <div class="flex items-center justify-between gap-3">
          <span>Only liked</span>
          <RSwitch v-model="onlyLiked" label="Only liked" />
        </div>
        <RButton variant="primary" wide @click="close">
          Apply
        </RButton>
      </div>
    </template>
  </RPopover>
</template>
```
<!-- demo:end -->

## Notes

- Give it a `label`: a screen reader says it when the focus moves in.
- Bind `attrs` to the trigger: it carries `aria-expanded` and `aria-controls`.
- The box has no padding of its own: the content decides (a list goes edge to edge, a
  form takes `0.75rem`).
- The box is a raised surface: controls inside it step their fills up by themselves.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` | `string` |  | What the box is, for a screen reader: "Filters". |
| `align` | `"start" \| "end"` | `"start"` | Which edge of the button the box lines up with. |
| `wide` | `boolean` |  | The wrapper fills the row (when the button inside does). |
| `v-model:open` | `boolean` | `false` | Whether the box is showing. Optional: without it the popover keeps its own state. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `trigger` | `{ open: boolean; toggle: () => void; attrs: { 'aria-expanded': boolean; 'aria-controls': string; 'aria-haspopup': "dialog"; }; }` | The button that opens the box. Bind `attrs` to it and call `toggle` when it is pressed. |
| `default` | `{ close: () => void; }` | What the box holds. `close` closes it, e.g. after applying a choice. |
<!-- api:end -->
