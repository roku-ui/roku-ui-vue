# RConfirmHost

Renders the question asked through [`useConfirm`](../composables.md#useconfirm). Mount it
once, near the root of the app. The library has no text of its own, so the two default
button labels are given here, in the user's language.

## Example

Mount it once, with the default labels of the two buttons:

```vue
<!-- App.vue -->
<template>
  <RouterView />
  <RConfirmHost confirm-label="Confirm" cancel-label="Cancel" />
</template>
```

Then ask from anywhere:

<!-- demo:start -->
```vue
<script setup lang="ts">
import { useConfirm, useToast } from '@roku-ui/vue'

const { confirm } = useConfirm()
const toast = useToast()

async function publish(): Promise<void> {
  const yes = await confirm({
    title: 'Publish this playlist?',
    message: 'Anyone with the link can listen.',
    confirmLabel: 'Publish',
  })
  if (yes) {
    toast.show('Published')
  }
}

async function remove(): Promise<void> {
  const yes = await confirm({
    title: 'Delete this playlist?',
    message: 'Its tracks stay in the library.',
    confirmLabel: 'Delete',
    danger: true,
  })
  if (yes) {
    toast.show('Deleted')
  }
}
</script>

<template>
  <button type="button" class="btn" @click="publish">
    Publish
  </button>
  <button type="button" class="btn btn--danger" @click="remove">
    Delete
  </button>
</template>
```
<!-- demo:end -->

## Notes

- With `danger: true` the confirm button takes the danger tone and focus starts on
  cancel, so a stray Enter destroys nothing.
- A second question replaces a pending one, which resolves `false`.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `confirmLabel` (required) | `string` |  | Default label of the button that goes ahead: "Confirm", "确定". |
| `cancelLabel` (required) | `string` |  | Default label of the button that backs out: "Cancel", "取消". |
<!-- api:end -->
