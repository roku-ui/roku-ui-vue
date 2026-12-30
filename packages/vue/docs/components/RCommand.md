# RCommand

A search over the page, opened by a key: pages to go to, things to open, actions to run.
To choose the value of a field, use [`RSelect`](RSelect.md) or
[`RCombobox`](RCombobox.md).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { CommandItem } from "@roku-ui/vue";
import { hotkeyLabel, RCommand, useHotkey, useToast } from "@roku-ui/vue";
import { ref } from "vue";

const open = ref(false);
const toast = useToast();

useHotkey("mod+k", () => {
  open.value = true;
});

const items: CommandItem[] = [
  {
    value: "tracks",
    label: "Tracks",
    icon: "i-jannchie-music",
    group: "Go to",
    keywords: ["songs"],
  },
  { value: "playlists", label: "Playlists", icon: "i-jannchie-list", group: "Go to" },
  {
    value: "settings",
    label: "Settings",
    icon: "i-jannchie-settings",
    group: "Go to",
    keywords: ["preferences"],
  },
  {
    value: "new",
    label: "New playlist",
    note: "Empty, to fill from the library",
    icon: "i-jannchie-plus",
    group: "Do",
    hint: "N",
  },
];
</script>

<template>
  <button
    type="button"
    class="search-trigger"
    aria-haspopup="dialog"
    aria-keyshortcuts="Control+K Meta+K"
    @click="open = true"
  >
    <span class="i-jannchie-search" aria-hidden="true" />
    <span class="search-trigger__text">Pages and actions</span>
    <kbd class="kbd" aria-hidden="true">{{ hotkeyLabel("mod+k") }}</kbd>
  </button>

  <RCommand
    v-model:open="open"
    :items="items"
    label="Search and commands"
    placeholder="Pages and actions"
    empty-label="Nothing found"
    close-label="Close"
    @select="toast.show($event.label)"
  />
</template>
```
<!-- demo:end -->

## Opened by a key

Put one at the root, and open it from anywhere but a layer that is already open:

```ts
import { useHotkey } from '@roku-ui/vue'

// Ctrl K, or ⌘ K on a Mac; `useHotkey` stays out of the way of a layer already open.
useHotkey('mod+k', () => {
  open.value = true
})
```

Give the same search a button too: a phone has no keys. `.search-trigger`, as in the
example, stands where a search field would and shows the key; add
`.search-trigger--collapse` in a page header, where a narrow screen has room only for
its icon. On a Mac write `⌘ K` in it.

## A search on a server

Turn `filter` off and pass what the server answered. `loading` shows a spinner in the
field, and holds `empty-label` back until the answer is there:

```vue
<RCommand
  v-model:open="open"
  v-model:query="query"
  :items="results"
  :filter="false"
  :loading="pending"
  label="Search tracks"
  empty-label="Nothing found"
  @select="router.push(`/tracks/${$event.value}`)"
/>
```

## Notes

- `items` may hold fields of your own: `select` gives back the same item. The component
  closes itself first; what choosing does is up to the app.
- An item is found by its `label` however it is written, its first letters, a short form,
  one wrong letter, its `keywords` and its `note`. `group` and `hint` narrow: with two
  words, one may name the group. The same matching is there for a list of your own:
  [`matchScore`](../composables.md#matchscore) and
  [`matchParts`](../composables.md#matchparts).
- The items of one `group` stand next to each other in `items`. While something is typed,
  the group with the best match comes first.
- Give an item that is a page its `href`: Ctrl and a press opens it in a new tab. A plain
  press still only emits `select`, so a router can take it.
- `code` on an item sets its label in the monospace font: a class, a command.
- What was typed stays, selected, for the next time. Bind `v-model:query` and empty it to
  start fresh.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `items` (required) | `readonly T[]` |  | What can be found, in the order shown while nothing is typed. |
| `label` (required) | `string` |  | What it is, for a screen reader: "Search and commands". |
| `placeholder` | `string` |  | Shown in the empty field. |
| `emptyLabel` | `string` |  | Shown when nothing is found. Without it the list is left empty. |
| `closeLabel` | `string` |  | Name of the close button, in the user's language. Without it there is none, and a phone, which has no Esc, closes it by a press beside it. |
| `filter` | `boolean` | `true` | Finds and orders the items by what is typed. Turn it off when `items` already are the answer to `query`. |
| `loading` | `boolean` |  | More is on its way: a spinner shows in the field, and `emptyLabel` waits. |
| `v-model:open` (required) | `boolean` |  | Whether it is showing. |
| `v-model:query` | `string` | `""` | What is typed. Bind it to search elsewhere. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `select` | `[item: T]` | An item was chosen. It has closed: go there, or run it. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `filters` |  | Between the field and the list: chips that narrow the search. Prevent their mousedown, and focus stays in the field. |
| `item` | `{ item: T; query: string; active: boolean; }` | The inside of an item, in place of its icon, label, note and hint. |
| `footer` |  | Under the list: what the keys do. |
<!-- api:end -->
