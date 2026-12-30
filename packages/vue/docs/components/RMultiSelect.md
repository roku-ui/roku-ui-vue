# RMultiSelect

Choose several values from a list: a button that says what is chosen, which opens a list
of options with a box each. Choosing does not close the list. Made for the filters of a
toolbar; for one value, use [`RSelect`](RSelect.md).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { SelectOption } from "@roku-ui/vue";
import { RMultiSelect } from "@roku-ui/vue";
import { ref } from "vue";

const agents: SelectOption[] = [
  { value: "claude", label: "Claude Code" },
  { value: "codex", label: "Codex" },
  { value: "gemini", label: "Gemini", note: "beta" },
];
const agent = ref<string[]>([]);

const models: SelectOption[] = [
  "claude-fable-5-2",
  "claude-opus-5-5",
  "claude-sonnet-5-5",
  "claude-haiku-5-5",
  "gpt-5.2",
  "gpt-5.2-mini",
  "gemini-3-pro",
  "gemini-3-flash",
  "deepseek-v4",
  "qwen-max",
].map((id) => ({ value: id, label: id }));
const model = ref<string[]>(["claude-opus-5-5", "gpt-5.2"]);
</script>

<template>
  <!-- A filter of a toolbar: a few options -->
  <RMultiSelect
    v-model="agent"
    :options="agents"
    label="Agent"
    placeholder="Agent"
    clear-label="Clear"
  />

  <!-- A long list: a field to narrow it, and words of the app's own on the button -->
  <RMultiSelect
    v-model="model"
    :options="models"
    label="Model"
    placeholder="Model"
    :summary="(chosen) => `${chosen.length} models`"
    search-label="Search models"
    empty-label="No model matches"
    clear-label="Clear"
  />
</template>
```
<!-- demo:end -->

## Notes

- Options fetched when they are needed: start on `open`, and set `loading` until they are
  here.
- `v-model` is an array of the chosen values, kept in the order of the options. Empty
  means nothing is chosen: the button shows the `placeholder` and is not filled.
- With several chosen, the button shows the first label and how many more (`Claude +2`).
  Give `summary` to say it in the app's words: `` chosen => `${chosen.length} models` ``.
- It draws no text of its own. `searchLabel` puts a field over the list that narrows it
  (give it for a long list), `emptyLabel` is what that field says when nothing matches,
  and `clearLabel` puts an action under the list that chooses nothing again.
- `description` puts a line under an option that says what choosing it means; `note` is a
  fact beside its name.
- An option with a `group` stands under a heading of that name; neighbours naming the same
  group share one. Give the options in the order of their groups. The filter field finds a group by its
  name, with everything under it.
- Ctrl/⌘+A turns every option in view on, or off when they all are.
- The button takes the fill of a filter in effect whenever something is chosen, by
  itself: unlike `RSelect`, which takes `set` because only the app knows its default,
  here nothing chosen is the default.
- `class` and `style` go to the box; every other attribute (`id`, `name`,
  `aria-invalid`, `aria-describedby`, `data-*`) and every listener goes to the button.
- `label` is read by a screen reader; it is not drawn.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `options` (required) | `readonly SelectOption<T>[]` |  | What can be chosen, in order. |
| `label` (required) | `string` |  | What is being chosen, for a screen reader: "Agent", "Model". |
| `placeholder` | `string` |  | Shown on the button while nothing is chosen: the name of the filter, or what none means ("All agents"). |
| `summary` | `((chosen: SelectOption<T>[]) => string)` |  | What the button says for the chosen options. Left out, it is the first label and how many more: "Claude +2". |
| `searchLabel` | `string` |  | Puts a field over the list that narrows it to the options containing what is typed. Its accessible name and placeholder, in the user's language: "Search agents". |
| `clearLabel` | `string` |  | Puts an action under the list, while something is chosen, that chooses nothing again. Its text, in the user's language: "Clear". |
| `loading` | `boolean` |  | The options are on their way: a spinner in the list, after those that are here. |
| `emptyLabel` | `string` |  | Shown in place of the list when the filter matches nothing, in the user's language: "No match". |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` fits a narrow place: a sidebar, the heading row of a card; `lg` a form that stands alone. |
| `wide` | `boolean` |  | Fills the row and reads like an input: for a form field. |
| `icon` | `IconSource` |  | An icon before the value: a class or a component. |
| `align` | `"start" \| "end"` | `"start"` | Which edge of the button the list lines up with. |
| `disabled` | `boolean` |  | It cannot be opened now. |
| `v-model` (required) | `T[]` |  | The chosen values, in the order of the options. Empty means none is chosen: the placeholder shows. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `open` | `[]` | The list was opened: the time to load options that are fetched when they are needed. |
<!-- api:end -->
