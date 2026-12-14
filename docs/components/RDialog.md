# RDialog

A modal dialog: a titled box over a scrim. It moves focus inside when it opens, keeps
Tab there, closes on Esc or a press on the scrim, and gives focus back when it closes.

For a yes/no question, do not build a dialog: use [`useConfirm`](../composables.md#useconfirm).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RDialog } from '@roku-ui/vue'
import { ref } from 'vue'

const open = ref(false)
const name = ref('')

function create(): void {
  open.value = false
}
</script>

<template>
  <button type="button" class="btn btn--primary" @click="open = true">
    New playlist
  </button>

  <RDialog v-model:open="open" title="New playlist" close-label="Close">
    <form id="new-playlist" @submit.prevent="create">
      <label class="field">
        <span class="field__label">Name</span>
        <input v-model="name" class="input" placeholder="Evening rotation">
      </label>
    </form>
    <template #footer>
      <button type="button" class="btn btn--ghost" @click="open = false">
        Cancel
      </button>
      <button type="submit" form="new-playlist" class="btn btn--primary">
        Create
      </button>
    </template>
  </RDialog>
</template>
```
<!-- demo:end -->

## Notes

- Focus starts on the element marked `data-autofocus`, else on the first field or button
  of the body, else of the footer.
- The footer holds the actions, the main one last. Cancel is `btn btn--ghost`; the main
  action is `btn btn--primary`, or `btn btn--danger` when it destroys something.
- While a submission is in flight, pass `:dismissible="false"` so the dialog cannot be
  closed under the request.
- A select, popover or menu opened inside a dialog is drawn over it, not clipped by it.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `title` (required) | `string` |  | The dialog's name: its heading, and what a screen reader announces. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` for a short question, `lg` for a form with several fields. |
| `closeLabel` | `string` |  | Name of the close button in the header, in the user's language. Without it there is no close button. |
| `dismissible` | `boolean` | `true` | Whether Esc and a press on the scrim close it. Turn off while a submission is in flight. |
| `role` | `"dialog" \| "alertdialog"` | `"dialog"` | `alertdialog` for a question that interrupts and must be answered. |
| `v-model:open` (required) | `boolean` |  | Whether the dialog is showing. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `close` | `[]` | The user dismissed it (Esc, scrim or close button), after `open` turned false. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `default` |  | The body. It scrolls when taller than the window. |
| `footer` |  | The actions, right-aligned: the main one last. |
<!-- api:end -->
