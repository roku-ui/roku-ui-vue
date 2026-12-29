# RSelect

Choose one value from a list: a button showing the current value, which opens a list
with the chosen item ticked. Use it instead of a native `<select>`. For up to about four
options that fit in a row, use [`RSegmented`](RSegmented.md).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { SelectOption } from "@roku-ui/vue";
import { RSelect } from "@roku-ui/vue";
import { ref } from "vue";

type Sort = "recent" | "title" | "plays";

const options: SelectOption<Sort>[] = [
  { value: "recent", label: "Recently added" },
  { value: "title", label: "Title" },
  { value: "plays", label: "Play count", note: "high to low" },
];
const sort = ref<Sort | null>("recent");

// Options that name a group stand under its heading.
const models: SelectOption[] = [
  {
    value: "claude-fable-5-2",
    label: "Claude Fable 5.2",
    group: "Anthropic",
    keywords: ["claude-fable-5-2"],
  },
  { value: "claude-opus-5-5", label: "Claude Opus 5.5", group: "Anthropic" },
  { value: "claude-haiku-5-5", label: "Claude Haiku 5.5", group: "Anthropic" },
  { value: "local/small", label: "small", note: "8k", group: "On this machine" },
  { value: "local/large", label: "large", note: "32k", group: "On this machine" },
];
const model = ref<string | null>("claude-opus-5-5");
</script>

<template>
  <!-- In a toolbar -->
  <RSelect v-model="sort" :options="options" label="Sort by" icon="i-jannchie-sort-descending" />

  <!-- Under a composer: every model, by who serves it -->
  <RSelect v-model="model" :options="models" label="Model" size="sm" />

  <!-- A list too long to look through, with a field over it -->
  <RSelect
    v-model="model"
    :options="models"
    label="Model"
    search-label="Search models"
    empty-label="No match"
  />

  <!-- In a form, as a field -->
  <div class="field w-full">
    <span class="field__label">Sort by</span>
    <RSelect v-model="sort" :options="options" label="Sort by" wide />
  </div>
</template>
```
<!-- demo:end -->

## Notes

- Options fetched when they are needed: start on `open`, and set `loading` until they are
  here.
- `label` is read by a screen reader; it is not drawn. A visible label is a
  `.field__label` or `.form-row__label` beside it.
- `description` puts a line under an option that says what choosing it means; `note` is a
  fact beside its name. A list where most options need one is read, not glanced at: keep it
  short.
- The value type follows the options, strings or numbers: `SelectOption<Sort>[]` makes `v-model` a `Sort`.
- An option with a `group` stands under a heading of that name; neighbours naming the same
  group share one. Give the options in the order of their groups: the models of each provider, the
  zones of each region.
- `search-label` puts a field over the list that narrows it to the options containing what is
  typed, in their label, their `group` or their `keywords` (the id of a model, the code of a
  currency). Use it where the list is too long to look through. Give `empty-label` with it.
- `set` marks a value that is a filter in effect (anything but the default), so a
  toolbar shows which filters are on. It is a prop because a select always holds a value
  and only the app knows which one is the default; `RMultiSelect` needs none, since
  anything chosen there is a filter in effect.
- `class` and `style` go to the box (give it a width with `class="w-72"`); every other
  attribute (`id`, `name`, `aria-invalid`, `aria-describedby`, `data-*`) and every
  listener goes to the button, so `<label for>` and a form address the control.
  `aria-invalid="true"` marks a value the form will not take, as on an `.input`.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `options` (required) | `readonly SelectOption<T>[]` |  | What can be chosen, in order. |
| `label` (required) | `string` |  | What is being chosen, for a screen reader: "Sort by", "Language". |
| `placeholder` | `string` |  | Shown on the button when the value matches no option. |
| `searchLabel` | `string` |  | Puts a field over the list that narrows it to the options containing what is typed. Its accessible name and placeholder, in the user's language: "Search models". |
| `loading` | `boolean` |  | The options are on their way: a spinner in the list, after those that are here. |
| `emptyLabel` | `string` |  | Shown in place of the list when the filter matches nothing, in the user's language: "No match". |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` fits a narrow place: a sidebar, the heading row of a card; `lg` a form that stands alone. |
| `wide` | `boolean` |  | Fills the row and reads like an input: for a form field. |
| `icon` | `IconSource` |  | An icon before the value: a class or a component. |
| `set` | `boolean` |  | The value is a filter in effect: the button takes the fill of a chosen option. |
| `align` | `"start" \| "end"` | `"start"` | Which edge of the button the list lines up with. |
| `disabled` | `boolean` |  | It cannot be opened now. |
| `v-model` (required) | `T \| null` |  | The chosen value. `null` means none is chosen: the placeholder shows. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `open` | `[]` | The list was opened: the time to load options that are fetched when they are needed. |
<!-- api:end -->
