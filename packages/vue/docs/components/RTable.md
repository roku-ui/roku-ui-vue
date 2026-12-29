# RTable

Rows compared down their columns, with a keyboard: one row is current, rows can be selected,
ordered by a column, and opened to show the rows in them.

Figures that are only read need no component: write a
[`.table`](../reference/classes.md#table) by hand. A hierarchy with nothing to compare is
an [`RTree`](RTree.md).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { TableColumn, TableRow, TableSort } from "@roku-ui/vue";
import { RButton, RTable, useMenu } from "@roku-ui/vue";
import { computed, ref } from "vue";

interface File extends TableRow {
  kb?: number;
  changed?: string;
  children?: File[];
}

const folder = { icon: "i-jannchie-folder", openIcon: "i-jannchie-folder-open" };
const file = { icon: "i-jannchie-file-text" };

const files: File[] = [
  {
    key: "src",
    label: "src",
    note: "4",
    ...folder,
    children: [
      {
        key: "src/components",
        label: "components",
        note: "2",
        ...folder,
        children: [
          {
            key: "src/components/RTree.vue",
            label: "RTree.vue",
            kb: 9,
            changed: "2026-12-12",
            ...file,
          },
          {
            key: "src/components/RTable.vue",
            label: "RTable.vue",
            kb: 14,
            changed: "2026-12-15",
            ...file,
          },
        ],
      },
      { key: "src/index.ts", label: "index.ts", kb: 2, changed: "2026-12-15", ...file },
      { key: "src/old.ts", label: "old.ts", kb: 1, changed: "2026-08-02", muted: true, ...file },
    ],
  },
  { key: "README.md", label: "README.md", kb: 3, changed: "2026-11-30", ...file },
];

const columns: TableColumn[] = [
  { key: "name", title: "Name", sortable: true },
  { key: "changed", title: "Changed", width: "7rem", sortable: true, hideBelow: "sm" },
  { key: "kb", title: "Size", width: "5rem", numeric: true, sortable: true },
];

const sort = ref<TableSort | null>(null);
const expanded = ref(["src"]);
const current = ref<string>();
const selected = ref<string[]>([]);
const opened = ref("");

// The table draws the rows in the order given: sort siblings among siblings.
function compare(a: File, b: File): number {
  if (!sort.value) {
    return 0;
  }
  const { by, dir } = sort.value;
  const order =
    by === "kb"
      ? (a.kb ?? 0) - (b.kb ?? 0)
      : by === "changed"
        ? (a.changed ?? "").localeCompare(b.changed ?? "")
        : a.label.localeCompare(b.label);
  return dir === "ascending" ? order : -order;
}
function ordered(list: readonly File[]): File[] {
  return [...list]
    .sort((a, b) => Number(!!b.children) - Number(!!a.children) || compare(a, b))
    .map((row) => (row.children ? { ...row, children: ordered(row.children) } : row));
}
const rows = computed(() => ordered(files));

const { openFromEvent } = useMenu();
function menu(event: MouseEvent | KeyboardEvent, row: File): void {
  openFromEvent(event, [
    { id: "open", label: "Open", onSelect: () => (opened.value = row.label) },
    { id: "delete", label: "Delete", danger: true },
  ]);
}
</script>

<template>
  <div class="w-full">
    <RTable
      v-model:sort="sort"
      v-model:expanded="expanded"
      v-model:current="current"
      v-model:selected="selected"
      :columns="columns"
      :rows="rows"
      label="Files"
      selectable
      @activate="opened = $event.label"
      @menu="menu"
    >
      <template #actions="{ row }">
        <RButton size="sm" icon="i-jannchie-dots" label="More" @click="menu($event, row)" />
      </template>
      <template #cell-kb="{ row }">
        {{ row.kb ? `${row.kb} KB` : "" }}
      </template>
    </RTable>
    <p class="text-text-3 m-0 mt-3 text-sm">
      {{ selected.length }} selected<template v-if="opened"> · opened {{ opened }} </template>
    </p>
  </div>
</template>
```
<!-- demo:end -->

## Notes

- The first column names the row: it shows `label`, after the arrow and the `icon`. Every other column shows the field of the row that has its `key`, or what the
  slot `cell-<key>` draws: a date in the user's format, a chip, an ID in the monospace
  font.
- Rows may hold fields of their own. Extend `TableRow`, with `children` of the same type,
  and the slots and events give back that type.
- `sort` only says what was pressed: the table draws the arrow, and the app orders `rows`,
  siblings among siblings, so a row keeps the rows in it. A first press orders by the
  column (figures largest first), a second turns it round, a third sets `null`, the order
  given.
- `loading` puts a spinner where the rows will be, or dims those that are fetched again;
  `emptyLabel`, or the `empty` slot, says that there are none.
- A row with `children`, even empty, can be opened. `v-model:expanded` holds the open ones;
  `expandAll` opens all of them without touching it, for a search.
- A press makes a row current, and `activate` fires on Enter or a double click. To show the
  detail of whatever row is current in a `.side-pane`, follow `v-model:current` instead.
- `v-model:selected` holds only rows that hold none. How rows get into it is under
  [Selecting](#selecting).
- `hideBelow` goes by the width of the table, not of the window: a table beside an open
  pane drops its columns too. Leave out only what the detail of the row still shows.
- `sticky` keeps the names of the columns in view. The table does not scroll by itself:
  the page panel does, or a box of the app's own. Under a `.page-header`, which sticks in
  the same panel, give the table a box that scrolls.
- `menu` fires on a right click, the Menu key and Shift+F10; pass the event to
  `useMenu().openFromEvent`.
- `insertAt` shows the `insert` slot as the first row in a row (`''` for the top): the
  field a new one is typed into.
- Call `reveal(key)` on the component (a template ref) to open what a row is in, scroll to
  it and make it current; `focus()` goes to the current row. `visibleKeys` lists the rows
  as drawn.
- Every row open is a row drawn. Past a few thousand, set `virtual`: only the rows in view
  are drawn, with the keys, the selection and `reveal` working as before. Every row must
  then be as tall as the others (no cell that wraps), and the table must be in something
  that scrolls: a box of the app's own, or the page. Where the rows come from a server,
  page them instead ([`RPagination`](RPagination.md)).

## Selecting

With `selectable`, rows are selected as files are on a desktop. There is no box on a row:
the selected ones are filled, the current one a step less.

| With the pointer | |
| --- | --- |
| A press on a row | Selects it alone. On a row that holds rows, or its arrow: changes nothing |
| Ctrl or Cmd and a press | Adds it, or leaves it out. On a row that holds rows: everything in it |
| Shift and a press | All from the last row to it, in place of the selection; with Ctrl or Cmd, added to it |
| A drag, from anywhere on a row but a control | The rows the box touches; with Shift, Ctrl or Cmd, added. At the edge it scrolls; Esc puts back what was selected |

- **Passing over a closed row does not select what is in it.** Shift, a drag and Ctrl+A
  take only rows that are drawn, so nothing is selected (and then deleted) unseen. Space
  or Ctrl and a press on the row itself takes all of it, closed or not, and while it is
  closed a badge on it counts how many in it are selected.
- Moving with the arrow keys keeps the selection: go to a row and press Space to add it.
- Esc clears the selection and goes no further. With nothing selected the table leaves it
  alone, so the app can close a pane with it.
- Where the pointer is coarse (a touch screen) each row shows a box to tick, and a press
  on a row does not change the selection.
- Say how many are selected, with what can be done to them. A bar that appears must not
  push the table down: it would move the rows under a double click or a drag. Put it at
  the foot, or in a place that is always there.
- Keys of the app's own (J and K) can hand the table an arrow: dispatch a `keydown` with
  `key: 'ArrowDown'`, `bubbles: true` and the same `shiftKey` on the event's target.

## Keys

| Key | On a row | In a cell |
| --- | --- | --- |
| Up / Down | The row above or below | The same column, above or below |
| Right | Opens the row, then goes into its cells | The next cell or button |
| Left | Closes the row, or goes out to the one it is in | The cell before, then back to the row |
| Home / End | The first or last row | The first or last cell |
| Enter | Activates | Activates; on a button, presses it |
| Space | Adds the row to the selection, or leaves it out | The same; on a button, presses it |
| Shift + Up / Down / Home / End | Selects on the way, from where it started | The same, from its row |
| Ctrl or Cmd + A | Selects every row drawn | The same |
| Esc | Clears the selection | The same |
| `*` | Opens every row beside it | The same |

Those that select need `selectable`.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `columns` (required) | `readonly TableColumn[]` |  | The columns, in order. The first one names the row. |
| `rows` (required) | `readonly T[]` |  | The rows, in the order to draw them. They may hold fields of their own, for the columns. |
| `label` (required) | `string` |  | What the table holds, for a screen reader: "Runs", "Memories". |
| `selectable` | `boolean` |  | Rows can be selected, with the pointer, the keyboard or a box dragged over them: `v-model:selected`. |
| `sticky` | `boolean` |  | The names of the columns stay in view while the rows scroll under them. |
| `expandAll` | `boolean` |  | Every row open, whatever `expanded` says: while a search shows only what matches. |
| `insertAt` | `string` |  | The key of the row whose rows the `insert` slot leads; `''` for the top of the table. The row is shown open. |
| `loading` | `boolean` |  | The rows are being fetched: a spinner while there are none, and those there are step back. |
| `emptyLabel` | `string` |  | Said in place of the rows when there are none: "No runs yet". |
| `virtual` | `boolean` |  | Draw only the rows in view, for thousands of them. Every row must be as tall as the others; what scrolls is the nearest box around the table that does, or the page. |
| `v-model:sort` | `TableSort \| null` | `null` | The column the rows are ordered by, or null for the order given. |
| `v-model:expanded` | `string[]` | `[]` | The keys of the open rows. |
| `v-model:current` | `string` |  | The key of the current row: where the keyboard is, and the row that stays filled. |
| `v-model:selected` | `string[]` | `[]` | The keys of the selected rows, with `selectable`. Never of a row that holds rows: of those in it. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `activate` | `[row: T]` | Enter was pressed on a row, or it was double-clicked. |
| `menu` | `[event: KeyboardEvent \| MouseEvent, row: T]` | The context menu was asked for on a row: a right click, the Menu key or Shift+F10. Open a `useMenu()` menu at the event. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `actions` | `{ row: T; depth: number; }` | Buttons for a row, at the end of its first column, shown when it is hovered or current. Use small icon buttons (`RButton size="sm"`). |
| `empty` |  | What stands in place of the rows when there are none, for more than the words of `emptyLabel`: an `.empty-state`. |
| `insert` | `{ depth: number; }` | A row of the app's own at the head of the row `insertAt` names: a field for a new one. |
<!-- api:end -->
