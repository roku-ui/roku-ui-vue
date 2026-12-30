<script setup lang="ts">
import type { SegmentedOption } from "@roku-ui/vue";
import { RSegmented } from "@roku-ui/vue";
import { ref } from "vue";

type View = "list" | "grid" | "table";
type Range = "7" | "30" | "90";

const views: SegmentedOption<View>[] = [
  { value: "list", label: "List", icon: "i-jannchie-list" },
  { value: "grid", label: "Grid", icon: "i-jannchie-layout-grid" },
  { value: "table", label: "Table", icon: "i-jannchie-table" },
];
const ranges: SegmentedOption<Range>[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];
const view = ref<View | null>("list");
const range = ref<Range | null>("30");
</script>

<template>
  <RSegmented v-model="view" :options="views" label="View" />

  <!-- Beside a label, inside a row of settings -->
  <RSegmented v-model="range" :options="ranges" label="Range" size="sm" />
</template>
