# RDialog

A modal dialog: a titled box over a scrim. It moves focus inside when it opens, keeps
Tab there, closes on Esc or a press on the scrim, and gives focus back when it closes.

For a yes/no question, do not build a dialog: use [`useConfirm`](../composables.md#useconfirm).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RButton, RDialog, RSegmented } from '@roku-ui/vue'
import { ref } from 'vue'

const open = ref(false)
const drawer = ref(false)
const sheet = ref(false)
const report = ref(false)
const range = ref('session')
const ranges = [
  { value: 'session', label: 'This session' },
  { value: 'month', label: '30 days' },
]
const name = ref('')

function create(): void {
  open.value = false
}
</script>

<template>
  <RButton variant="primary" @click="open = true">
    New playlist
  </RButton>
  <RButton @click="drawer = true">
    Open a drawer
  </RButton>
  <RButton @click="sheet = true">
    Open a sheet
  </RButton>
  <RButton @click="report = true">
    Open a report
  </RButton>

  <RDialog v-model:open="open" title="New playlist" close-label="Close">
    <form id="new-playlist" @submit.prevent="create">
      <label class="field">
        <span class="field__label">Name</span>
        <input v-model="name" class="input" placeholder="Evening rotation">
      </label>
    </form>
    <template #footer>
      <RButton variant="ghost" @click="open = false">
        Cancel
      </RButton>
      <RButton variant="primary" type="submit" form="new-playlist">
        Create
      </RButton>
    </template>
  </RDialog>

  <!-- A choice over the whole dialog stands in its header -->
  <RDialog v-model:open="report" title="Spend" close-label="Close" size="lg">
    <template #header>
      <RSegmented v-model="range" :options="ranges" label="Range" size="sm" />
    </template>
    <p class="dialog__text">
      {{ range === 'session' ? '$0.42 in this session' : '$18.30 in 30 days' }}
    </p>
  </RDialog>

  <!-- A drawer at the side, a sheet at the bottom -->
  <RDialog v-model:open="drawer" title="Up next" close-label="Close" placement="right" size="sm">
    <ul class="list">
      <li class="list-row">
        Aurora
      </li>
      <li class="list-row">
        Borealis
      </li>
    </ul>
  </RDialog>
  <RDialog v-model:open="sheet" title="Sort by" close-label="Close" placement="bottom" size="sm">
    <ul class="list">
      <li class="list-row">
        Recently added
      </li>
      <li class="list-row">
        Play count
      </li>
    </ul>
  </RDialog>
</template>
```
<!-- demo:end -->

## Notes

- Focus starts on the element marked `data-autofocus`, else on the first field or button
  of the body, else of the footer.
- The footer holds the actions, the main one last. Cancel is `variant="ghost"`; the main
  action is `variant="primary"`, or `variant="danger"` when it destroys something.
- `#header` stands between the title and the close button: the tabs of the dialog, a filter
  over all of it, a count. What belongs to one part of the body goes in the body.
- `placement="right"` or `"left"` makes it a drawer the height of the window, for the
  detail of a thing without leaving the list. `placement="bottom"` makes it a sheet: what
  a phone shows in place of a popover. Focus, Esc and the scrim work the same.
- While a submission is in flight, pass `:dismissible="false"` so the dialog cannot be
  closed under the request.
- A select, popover or menu opened inside a dialog is drawn over it, not clipped by it.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `title` (required) | `string` |  | The dialog's name: its heading, and what a screen reader announces. |
| `description` | `string` |  | A sentence under the title that says what it is about; a screen reader reads it after the title. |
| `size` | `"sm" \| "md" \| "lg" \| "xl" \| "full"` | `"md"` | `sm` for a short question, `lg` for a form with several fields, `xl` for something read at length: a preview, a table, a diff, `full` for the whole window. |
| `placement` | `"center" \| "right" \| "left" \| "bottom"` | `"center"` | Where it sits: the middle of the window, a drawer the height of the window at its `right` or `left`, or a sheet at the `bottom`. |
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
| `header` |  | What stands in the header after the title: the tabs of the dialog, a filter over all of it, a count. It fills the row up to the close button, and wraps where there is no room. |
| `footer` |  | The actions, right-aligned: the main one last. |
<!-- api:end -->
