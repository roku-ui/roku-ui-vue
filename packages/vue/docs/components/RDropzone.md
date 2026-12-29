# RDropzone

Where files are dropped, or chosen: an area that takes a drop from the desktop and opens
the file picker on a press. It hands the files over and keeps none.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RDropzone, useToast } from "@roku-ui/vue";
import { ref } from "vue";

const toast = useToast();
const names = ref<string[]>([]);

function add(files: File[]): void {
  names.value.push(...files.map((file) => file.name));
}

function refuse(files: File[]): void {
  toast.show({ message: `${files.length} skipped: not an image`, tone: "danger" });
}
</script>

<template>
  <RDropzone
    v-slot="{ over }"
    label="Add images"
    accept="image/*"
    multiple
    class="w-full"
    @files="add"
    @rejected="refuse"
  >
    <span class="i-jannchie-upload" aria-hidden="true" />
    {{ over ? "Drop to add" : "Drop images here, or press to choose" }}
  </RDropzone>
  <ul v-if="names.length > 0" class="list w-full">
    <li v-for="name in names" :key="name" class="list-row">
      {{ name }}
    </li>
  </ul>
</template>
```
<!-- demo:end -->

## Notes

- Listing the files, showing progress and uploading are the app's: `files` hands over
  `File` objects and the area goes back to waiting.
- `accept` works as on `<input type="file">` (`audio/*`, `.json,.png`). The picker already
  hides other files; from a drop they are left out and reported by `rejected`, so the app
  can say why nothing happened.
- Without `multiple`, a drop of several files gives the first one.
- The slot is told `over` while files are held over the area, to change its words.
- For files dropped anywhere on a conversation, [`RComposer`](RComposer.md) has its own
  `files` event.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the files are for, in the user's language: the accessible name of the picker. |
| `accept` | `string` |  | The kinds of file taken, as for `<input type="file">`: `audio/*`, `.json,.png`. |
| `multiple` | `boolean` |  | More than one file at a time. |
| `disabled` | `boolean` |  | Nothing can be added now. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `files` | `[files: File[]]` | Files were dropped or chosen: the ones that match `accept`. |
| `rejected` | `[files: File[]]` | A drop held files that do not match `accept`: those files. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `default` | `{ over: boolean; }` | What the area says: an icon, a line of text. It is told whether files are held over it. |
<!-- api:end -->
