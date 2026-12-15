# RTree

Things nested in things, opened a level at a time: folders and files, paths and the notes
at them, the sections of a document. A node with `children` is a branch; it opens to show
them one level in, under a guide line.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { TreeNode } from '@roku-ui/vue'
import { RButton, RTree, useMenu } from '@roku-ui/vue'
import { computed, ref } from 'vue'

const folder = { icon: 'i-jannchie-folder', openIcon: 'i-jannchie-folder-open' }
const file = { icon: 'i-jannchie-file-text' }

const files: TreeNode[] = [
  { key: 'src', label: 'src', note: '4', ...folder, children: [
    { key: 'src/components', label: 'components', note: '2', ...folder, children: [
      { key: 'src/components/RTree.vue', label: 'RTree.vue', ...file },
      { key: 'src/components/RTabs.vue', label: 'RTabs.vue', ...file },
    ] },
    { key: 'src/index.ts', label: 'index.ts', ...file },
    { key: 'src/old.ts', label: 'old.ts', muted: true, ...file },
  ] },
  { key: 'docs', label: 'docs', note: '1', ...folder, children: [
    { key: 'docs/rules.md', label: 'rules.md', ...file },
  ] },
  { key: 'README.md', label: 'README.md', ...file },
]
const sizes: Record<string, number> = {
  'src/components/RTree.vue': 9,
  'src/components/RTabs.vue': 4,
  'src/index.ts': 2,
  'src/old.ts': 1,
  'docs/rules.md': 7,
  'README.md': 3,
}

// The tree draws nodes in the order given: sort siblings among siblings, folders first.
type Column = 'name' | 'size'
const sort = ref<{ by: Column, dir: 'ascending' | 'descending' } | null>(null)
function sortBy(by: Column): void {
  // Names start A to Z, sizes largest first; a second click turns it round, a third goes back to the order given.
  const first = by === 'name' ? 'ascending' : 'descending'
  const now = sort.value
  if (now?.by !== by) {
    sort.value = { by, dir: first }
    return
  }
  sort.value = now.dir === first ? { by, dir: first === 'ascending' ? 'descending' : 'ascending' } : null
}
function ordered(list: readonly TreeNode[]): TreeNode[] {
  const order = sort.value
  const value = (node: TreeNode): string | number => order?.by === 'size' ? sizes[node.key] ?? 0 : node.label
  const sorted = order === null
    ? [...list]
    : [...list].sort((a, b) => {
        const [x, y] = [value(a), value(b)]
        const compared = x < y ? -1 : x > y ? 1 : 0
        return order.dir === 'ascending' ? compared : -compared
      })
  return sorted
    .sort((a, b) => Number(Boolean(b.children)) - Number(Boolean(a.children)))
    .map(node => node.children ? { ...node, children: ordered(node.children) } : node)
}
const nodes = computed(() => ordered(files))
const ariaSort = (by: Column) => sort.value?.by === by ? sort.value.dir : 'none'

const expanded = ref(['src'])
const current = ref<string>()
const selected = ref<string[]>([])
const opened = ref('')

const { openFromEvent } = useMenu()
function menu(event: MouseEvent | KeyboardEvent, node: TreeNode): void {
  openFromEvent(event, [
    { id: 'open', label: 'Open', onSelect: () => (opened.value = node.label) },
    { id: 'rename', label: 'Rename', shortcut: 'F2' },
    { id: 'd', divider: true },
    { id: 'delete', label: 'Delete', danger: true },
  ])
}
</script>

<template>
  <div class="w-full">
    <div class="tree-head">
      <span class="tree-head__name" role="columnheader" :aria-sort="ariaSort('name')">
        <button type="button" class="table__sort" @click="sortBy('name')">Name</button>
      </span>
      <span class="tree-head__meta">
        <span class="w-12 text-right" role="columnheader" :aria-sort="ariaSort('size')">
          <button type="button" class="table__sort" @click="sortBy('size')">Size</button>
        </span>
      </span>
    </div>
    <RTree
      v-model:expanded="expanded"
      v-model:current="current"
      v-model:selected="selected"
      :nodes="nodes"
      label="Files"
      selectable
      @activate="opened = $event.label"
      @menu="menu"
    >
      <template #actions="{ node }">
        <RButton size="sm" icon="i-jannchie-dots" label="More" @click="menu($event, node)" />
      </template>
      <template #meta="{ node }">
        <span class="w-12 text-right">{{ sizes[node.key] ? `${sizes[node.key]} KB` : '' }}</span>
      </template>
    </RTree>
    <p class="text-text-3 m-0 mt-3 text-sm">
      {{ selected.length }} ticked<template v-if="opened">
        · opened {{ opened }}
      </template>
    </p>
  </div>
</template>
```
<!-- demo:end -->

## Notes

- The tree draws what it is given: build `nodes` from your data on every change (a
  `computed`), and keep what the person did in the models. `v-model:expanded` holds the
  open branches; store it (`localStorage`) to bring the tree back as it was.
- `v-model:current` is the row the keyboard is on, and the one that stays filled. It is
  not the selection: with `selectable`, ticked leaves are `v-model:selected`, and a
  branch's box ticks every leaf in it.
- `activate` fires for a leaf clicked or entered, and for a branch double-clicked: open
  the detail of the thing beside the tree (`.side-pane`). Follow `current` instead to
  show the detail of whatever row the arrow keys land on.
- `menu` fires on a right click, the Menu key and Shift+F10; pass the event to
  `useMenu().openFromEvent`, which opens under the row when the event came from a key.
- There is no type-ahead: letters are free for the app's own shortcuts. Listen for
  `keydown` on the tree and act on `current`; check `event.target` is a row
  (`[role=treeitem]`), so a key typed in the `insert` slot does nothing.
- `expandAll` opens every branch without touching `expanded`: while a search shows only
  what matches, and back as it was when the search is cleared.
- `insertAt` shows the `insert` slot as the first child of a branch (`''` for the top):
  the field a new child is typed into. The branch is shown open while it is there.
- Call `reveal(key)` on the component (a template ref) to open the ancestors of a node,
  scroll to it and make it current: from a breadcrumb, a link in the detail, a search.
- Give the `meta` columns fixed widths (`w-16 text-right`) so they line up down the tree.
  To name them, put a [`.tree-head`](../reference/classes.md#tree-head) right before the
  tree, with the same widths in `.tree-head__meta`; it stays in view while the rows scroll.
- To let the rows be ordered by a column, make its name a `.table__sort` button in a
  `role="columnheader"` that carries `aria-sort`, and sort `nodes` yourself: siblings
  among siblings, so a branch keeps its children. The tree draws nodes in the order given.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `nodes` (required) | `readonly TreeNode[]` |  | The nodes at the top, in order. |
| `label` (required) | `string` |  | What the tree holds, for a screen reader: "Files", "Memories". |
| `selectable` | `boolean` |  | Show a box on every row to tick it; the ticked leaves are `v-model:selected`. |
| `expandAll` | `boolean` |  | Every branch open, whatever `expanded` says: while a search shows only what matches. |
| `insertAt` | `string` |  | The key of the branch whose children the `insert` slot leads; `''` for the top of the tree. The branch is shown open. |
| `v-model:expanded` | `string[]` | `[]` | The keys of the open branches. |
| `v-model:current` | `string` |  | The key of the current row: where the keyboard is, and the row that stays filled. |
| `v-model:selected` | `string[]` | `[]` | The keys of the ticked leaves, with `selectable`. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `activate` | `[node: TreeNode]` | A leaf was clicked, or Enter was pressed on it; a branch was double-clicked. |
| `menu` | `[event: KeyboardEvent \| MouseEvent, node: TreeNode]` | The context menu was asked for on a row: a right click, the Menu key or Shift+F10. Open a `useMenu()` menu at the event. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `label` | `{ node: TreeNode; depth: number; open: boolean; }` | The label of a row, in place of `node.label`. |
| `meta` | `{ node: TreeNode; depth: number; }` | Columns at the end of a row: a date, a count. Give them fixed widths so they line up down the tree. |
| `actions` | `{ node: TreeNode; depth: number; }` | Buttons for a row, shown when it is hovered or current. Use small icon buttons (`RButton size="sm"`). |
| `insert` | `{ depth: number; }` | A row of the app's own at the head of the branch `insertAt` names: a field for a new child. |
<!-- api:end -->
