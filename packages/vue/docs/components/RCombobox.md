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
import { RAvatar, RCombobox } from "@roku-ui/vue";
import { ref, watch } from "vue";

const models: ComboboxOption[] = [
  { value: "claude-fable-5-2", note: "most capable" },
  { value: "claude-opus-5-5" },
  { value: "claude-sonnet-5-5" },
  { value: "claude-haiku-5-5", note: "fastest" },
];
const model = ref("claude-opus-5-5");

const folders = ["inbox", "projects/roku", "projects/audoria", "archive/2025"];
const folder = ref("");

interface Person extends ComboboxOption {
  fans: string;
}

const everyone: Person[] = [
  { value: "101", label: "Ana Ruiz", fans: "12.4k" },
  { value: "102", label: "Ben Okafor", fans: "8,210" },
  { value: "103", label: "Ana Ruiz", fans: "96" },
  { value: "104", label: "Chen Wei", fans: "1.2m" },
];
const recent = everyone.slice(1, 3).map((person) => ({ ...person, group: "Recent" }));

const query = ref("");
const people = ref<Person[]>(recent);
const searching = ref(false);
const opened = ref<Person>();

watch(query, (text, _, onCleanup) => {
  const words = text.trim().toLowerCase();
  searching.value = words !== "";
  if (!words) {
    people.value = recent;
    return;
  }
  // Stands for the request to the server.
  const request = setTimeout(() => {
    people.value = everyone.filter((person) => person.label!.toLowerCase().includes(words));
    searching.value = false;
  }, 400);
  onCleanup(() => clearTimeout(request));
});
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

  <!-- Finds a person on the server: choosing one opens a page, so the text stays -->
  <div class="field w-full">
    <RCombobox
      v-model="query"
      :options="people"
      :filter="false"
      :loading="searching"
      label="Find a person"
      placeholder="Find a person"
      empty-label="Nobody by that name"
      icon="i-jannchie-search"
      auto-highlight
      keep-text
      open-on-focus
      @select="opened = $event"
    >
      <template #option="{ option }">
        <RAvatar :label="option.label!" size="sm" round aria-hidden="true" />
        <span class="menu__label">{{ option.label }}</span>
        <span class="menu__shortcut tabular-nums">{{ option.fans }}</span>
      </template>
    </RCombobox>
    <span class="field__hint">{{
      opened ? `Opens /people/${opened.value}` : "Nobody chosen"
    }}</span>
  </div>
</template>
```
<!-- demo:end -->

## Notes

- `v-model` is the text in the field, whether it was typed or picked. The options are
  suggestions; nothing checks the text against them.
- Options are plain strings, or `{ value, label, note, group, disabled }` to add a quiet note, to
  put it under the heading of a group, or to show one that cannot be picked now. Typing the
  name of a group finds everything under it.
- Nothing is highlighted until an arrow key is pressed, so Enter on typed text keeps the
  text and still sends the form the field is in.
- Where the value is an id, give a `label`: it is what is read, filtered by and put in the
  field. Two options may share one. The text alone does not say which was meant: take the
  option from `select`.
- For a search on the server, set `loading` while it runs: the list stays with a spinner.
  `emptyLabel` says that nothing matched; without it the list closes.
- The list narrows to the options containing what was typed. With `:filter="false"` it
  shows the options as given: narrow them in the app, for a search on the server.
- `message` says anything else in the list, such as a failed search:
  `:message="failed ? 'Search failed' : undefined"`.
- To pick a person or a thing with a picture, draw the option in the `option` slot from an
  `RAvatar`, a `.menu__label` and a `.menu__shortcut` for a count at the far edge. An
  option may carry fields of its own; the slot and `select` have its type.
- Where choosing opens a page or inserts something, set `keep-text` and do it at `select`.
- `auto-highlight` makes Enter take the first option. Leave it off where Enter on typed
  text has to send the form. Set `loading` at the first letter, not when the request goes
  out: until then the first option of the text before is the one Enter takes.
- `open` says when the list was asked for, so nothing is fetched for a field that is only
  looked at. With `open-on-focus` that is as soon as the field is entered.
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
| `options` (required) | `readonly (string \| O)[]` |  | The values on offer, in order: plain strings, or objects to add a note or disable one. An object may carry more, for the `option` slot and `select`. |
| `label` (required) | `string` |  | What is being entered, for a screen reader: "Model", "Path". |
| `placeholder` | `string` |  | Shown while the field is empty. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. |
| `filter` | `boolean` | `true` | Narrow the list to the options containing what was typed. Turn it off when the app narrows them itself (a search on the server). |
| `loading` | `boolean` |  | The options are on their way: a spinner at the foot of the list. For a search on the server, with `filter` off. |
| `emptyLabel` | `string` |  | Said in the list when nothing matches what was typed: "No such model. It is used as typed." Without it the list closes. |
| `message` | `string` |  | Said at the foot of the list for as long as it is set, in place of `emptyLabel`: that the search failed. It waits while `loading`. |
| `icon` | `IconSource` |  | An icon before the text, a class or a component, in place of the arrow at the end: a magnifier, for a field that searches. |
| `autoHighlight` | `boolean` |  | Highlight the first option when the list opens and when other options arrive, so Enter takes it. For a field that only picks: Enter no longer keeps the text. Nothing is highlighted while `loading`, when the options are still those of the text before. |
| `keepText` | `boolean` |  | What was typed stays in the field when an option is chosen: for one that opens a page or inserts something, which is done at `select`. |
| `openOnFocus` | `boolean` |  | Open the list when the field gets the focus, not only at a press or a key: for one that has something to offer before anything is typed. |
| `autofocus` | `boolean` |  | Take the focus when it is mounted. With `openOnFocus` the list opens too. |
| `disabled` | `boolean` |  | Nothing can be entered now. |
| `v-model` (required) | `string` |  | The text in the field. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `open` | `[]` | The list was asked for: the time to load options that are fetched when they are needed. |
| `select` | `[option: O]` | An option was chosen: the whole of it, as it was given; a plain string comes as `{ value }`. The list has closed. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `option` | `{ option: O; active: boolean; }` | The inside of an option, in place of its label and note: a picture, a name, a count. |
<!-- api:end -->
