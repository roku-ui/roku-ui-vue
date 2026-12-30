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
