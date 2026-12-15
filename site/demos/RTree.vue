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
