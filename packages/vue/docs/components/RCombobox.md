# RCombobox

A text field that offers values: what is typed is the value, and a list under the field
suggests ones to pick. Use it where a value outside the list is still a valid answer: the
id of a model, a path, a tag. Where only the listed values are valid, use
[`RSelect`](RSelect.md). Use it instead of an `<input>` with a `<datalist>`.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { ComboboxOption } from "@roku-ui/vue";
import { RCombobox } from "@roku-ui/vue";
import { ref } from "vue";

const models: ComboboxOption[] = [
  { value: "claude-fable-5-2", note: "most capable" },
  { value: "claude-opus-5-5" },
  { value: "claude-sonnet-5-5" },
  { value: "claude-haiku-5-5", note: "fastest" },
];
const model = ref("claude-opus-5-5");

const folders = ["inbox", "projects/roku", "projects/audoria", "archive/2025"];
const folder = ref("");
</script>

<template>
  <!-- In a form: any id can be typed, the known ones are offered -->
  <div class="field w-full">
    <span class="field__label">Model</span>
    <RCombobox
      v-model="model"
      :options="models"
      label="Model"
      class="font-mono"
      spellcheck="false"
    />
    <span class="field__hint">Sending to <code>{{ model || "…" }}</code></span>
  </div>

  <!-- In a toolbar: plain strings, a width of its own -->
  <RCombobox
    v-model="folder"
    :options="folders"
    label="Move to"
    placeholder="Move to…"
    size="sm"
    class="w-48"
  />
</template>
```
<!-- demo:end -->

## Notes

- `v-model` is the text in the field, whether it was typed or picked. The options are
  suggestions; nothing checks the text against them.
- Options are plain strings, or `{ value, note, group, disabled }` to add a quiet note, to
  put it under the heading of a group, or to show one that cannot be picked now. Typing the
  name of a group finds everything under it.
- Nothing is highlighted until an arrow key is pressed, so Enter on typed text keeps the
  text and still sends the form the field is in.
- For a search on the server, set `loading` while it runs: the list stays with a spinner.
  `emptyLabel` says that nothing matched; without it the list closes.
- The list narrows to the options containing what was typed. With `:filter="false"` it
  shows the options as given: narrow them in the app, for a search on the server.
- The values in the list read in the font of the field: `class="font-mono"` on the
  component sets both, for ids and paths.
- `class` and `style` go to the box (give it a width with `class="w-72"`); every other
  attribute (`name`, `id`, `spellcheck, `aria-invalid`) and every listener goes to the `<input>`, as on
  `RSelect` and `RMultiSelect`.
- `label` is read by a screen reader; it is not drawn. A visible label is a
  `.field__label` or `.form-row__label` beside it.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `options` (required) | `readonly (string \| ComboboxOption)[]` |  | The values on offer, in order: plain strings, or objects to add a note or disable one. |
| `label` (required) | `string` |  | What is being entered, for a screen reader: "Model", "Path". |
| `placeholder` | `string` |  | Shown while the field is empty. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. |
| `filter` | `boolean` | `true` | Narrow the list to the options containing what was typed. Turn it off when the app narrows them itself (a search on the server). |
| `loading` | `boolean` |  | The options are on their way: a spinner at the foot of the list. For a search on the server, with `filter` off. |
| `emptyLabel` | `string` |  | Said in the list when nothing matches what was typed: "No such model. It is used as typed." Without it the list closes. |
| `disabled` | `boolean` |  | Nothing can be entered now. |
| `v-model` (required) | `string` |  | The text in the field. |
<!-- api:end -->
