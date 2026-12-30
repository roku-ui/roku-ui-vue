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
import { RButton, useConfirm, useToast } from "@roku-ui/vue";

const { confirm, prompt } = useConfirm();
const toast = useToast();

async function publish(): Promise<void> {
  const yes = await confirm({
    title: "Publish this playlist?",
    message: "Anyone with the link can listen.",
    confirmLabel: "Publish",
  });
  if (yes) {
    toast.show("Published");
  }
}

async function remove(): Promise<void> {
  const yes = await confirm({
    title: "Delete this playlist?",
    message: "Its tracks stay in the library.",
    confirmLabel: "Delete",
    danger: true,
    // The dialog stays until it is done.
    action: () => new Promise((resolve) => setTimeout(resolve, 1000)),
  });
  if (yes) {
    toast.show("Deleted");
  }
}

async function rename(): Promise<void> {
  const name = await prompt({
    title: "Rename this playlist",
    label: "Name",
    value: "Road trip",
    confirmLabel: "Rename",
  });
  if (name !== null) {
    toast.show(`Renamed to ${name}`);
  }
}
</script>

<template>
  <RButton @click="publish"> Publish </RButton>
  <RButton @click="rename"> Rename </RButton>
  <RButton variant="danger" @click="remove"> Delete </RButton>
</template>
```
<!-- demo:end -->

## Notes

- With `danger: true` the confirm button takes the danger tone and focus starts on
  cancel, so a stray Enter destroys nothing.
- With an `action` the dialog stays while it runs, its button turning, and cannot be left.
  When the action fails the dialog closes and `confirm` rejects: catch it and say why.
- `prompt` asks for a line of text and resolves to it, or to `null` when cancelled.
- A second question replaces a pending one, which resolves `false`.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `confirmLabel` (required) | `string` |  | Default label of the button that goes ahead: "Confirm". |
| `cancelLabel` (required) | `string` |  | Default label of the button that backs out: "Cancel". |
<!-- api:end -->
