# RTagField

Several short values typed into one field, each becoming a tag: the labels of a note, the
addresses a message goes to, the hosts a key is allowed on. Use it where any value may be
added; to pick several from a fixed list, use `RMultiSelect`.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RTagField } from "@roku-ui/vue";
import { ref } from "vue";

const labels = ref(["design", "review"]);
const recipients = ref<string[]>([]);
</script>

<template>
  <div class="grid w-80 gap-3">
    <RTagField
      v-model="labels"
      label="Labels"
      remove-label="Remove"
      placeholder="Add a label"
      :options="['bug', 'design', 'docs', 'performance', 'review']"
    />
    <RTagField
      v-model="recipients"
      label="Recipients"
      remove-label="Remove"
      placeholder="Addresses, separated by commas"
      :validate="(value) => value.includes('@')"
    />
  </div>
</template>
```
<!-- demo:end -->

## Notes

- Enter or a comma makes what is typed a tag. Text pasted with commas or line breaks
  becomes several tags at once.
- Backspace in the empty field takes the last tag back into the field, to be corrected.
  Each tag has a button that removes it, named by `remove-label`; a screen reader hears
  the tag with it.
- A value already there, past `max`, or refused by `validate` is not added: it stays in
  the field, which is marked invalid until it changes.
- `options` offers values under the field as they are typed, as `RCombobox` does; any
  other value can still be added.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the tags are, for a screen reader: "Labels", "Recipients". |
| `removeLabel` (required) | `string` |  | Names the button on each tag that removes it: "Remove". The tag says which. |
| `placeholder` | `string` |  | Shown while there is no tag and no text. |
| `options` | `readonly string[]` |  | Values offered under the field as they are typed. Any other value can still be added. |
| `max` | `number` |  | The most tags it takes; the field is hidden once they are there. |
| `validate` | `((value: string) => boolean)` |  | Whether a value may become a tag: `(value) => value.includes('@')`. One refused stays in the field, marked invalid. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. |
| `disabled` | `boolean` |  | Nothing can be added or removed now. |
| `v-model` (required) | `string[]` |  | The tags, in the order they were added. |
<!-- api:end -->
