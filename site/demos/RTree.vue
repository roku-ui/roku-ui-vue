<script setup lang="ts">
import type { TreeNode } from "@roku-ui/vue";
import { RButton, RTree, useMenu } from "@roku-ui/vue";
import { ref } from "vue";

const folder = { icon: "i-jannchie-folder", openIcon: "i-jannchie-folder-open" };
const file = { icon: "i-jannchie-file-text" };

const nodes: TreeNode[] = [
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
          { key: "src/components/RTree.vue", label: "RTree.vue", ...file },
          { key: "src/components/RTabs.vue", label: "RTabs.vue", ...file },
        ],
      },
      { key: "src/index.ts", label: "index.ts", ...file },
      { key: "src/old.ts", label: "old.ts", muted: true, ...file },
    ],
  },
  {
    key: "docs",
    label: "docs",
    note: "1",
    ...folder,
    children: [{ key: "docs/rules.md", label: "rules.md", ...file }],
  },
  { key: "README.md", label: "README.md", ...file },
];
const sizes: Record<string, string> = {
  "src/components/RTree.vue": "9 KB",
  "src/components/RTabs.vue": "4 KB",
  "src/index.ts": "2 KB",
  "src/old.ts": "1 KB",
  "docs/rules.md": "7 KB",
  "README.md": "3 KB",
};

const expanded = ref(["src"]);
const current = ref<string>();
const selected = ref<string[]>([]);
const opened = ref("");

const { openFromEvent } = useMenu();
function menu(event: MouseEvent | KeyboardEvent, node: TreeNode): void {
  openFromEvent(event, [
    { id: "open", label: "Open", onSelect: () => (opened.value = node.label) },
    { id: "rename", label: "Rename", shortcut: "F2" },
    { id: "d", divider: true },
    { id: "delete", label: "Delete", danger: true },
  ]);
}
</script>

<template>
  <div class="w-full">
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
        <span class="w-12 text-right">{{ sizes[node.key] }}</span>
      </template>
    </RTree>
    <p class="text-text-3 m-0 mt-3 text-sm">
      {{ selected.length }} selected<template v-if="opened"> · opened {{ opened }} </template>
    </p>
  </div>
</template>
