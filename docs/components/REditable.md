# REditable

Text that is edited where it stands: the title of a page, the name of a row. It reads as
text; a press turns it into a field. In a form, where a field is expected, use an
`.input`.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RButton, REditable } from '@roku-ui/vue'
import { ref } from 'vue'

const title = ref('Songs for the road')
const editable = ref<InstanceType<typeof REditable>>()
</script>

<template>
  <h2 class="page-title">
    <REditable ref="editable" v-model="title" label="Title" :maxlength="80" />
  </h2>
  <RButton size="sm" @click="editable?.edit()">
    Rename
  </RButton>
</template>
```
<!-- demo:end -->

## Notes

- Enter or leaving the field keeps what was typed; Esc puts the old text back. `v-model`
  changes only when it is kept, so a watcher on it can save.
- An emptied field puts the old text back, unless `clearable`.
- It takes the type around it: put it inside the heading, not the heading inside it.
- `edit()` on its ref starts the edit from elsewhere: "Rename" in a menu, F2 on a row.
  To ask for a name before there is anything to show, use the `prompt` of
  [`useConfirm`](../composables.md#useconfirm).

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the text is, for a screen reader: "Title", "Name". |
| `placeholder` | `string` |  | Shown while there is no text. |
| `clearable` | `boolean` |  | The text may be emptied. Without it, an emptied field puts the old text back. |
| `maxlength` | `number` |  | The most characters it takes. |
| `disabled` | `boolean` |  | It can only be read now. |
| `v-model` (required) | `string` |  | The text. It changes when the edit is kept, not at each key. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `cancel` | `[]` | The field was left without a change: Esc, or the same text. |
<!-- api:end -->
