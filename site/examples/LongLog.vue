<script setup lang="ts">
import { useLazyMount } from "@roku-ui/vue";
import { computed, useTemplateRef } from "vue";

interface Row {
  seq: number;
  level: "info" | "warn";
  text: string;
}

// 20,000 rows in groups of 100: a group is drawn only once it nears the view.
const rows: Row[] = Array.from({ length: 20_000 }, (_, seq) => ({
  seq,
  level: seq % 37 === 0 ? "warn" : "info",
  text: seq % 37 === 0 ? `retrying request ${seq}` : `fetched page ${seq} in ${10 + (seq % 90)} ms`,
}));
const groups = Array.from({ length: rows.length / 100 }, (_, n) => ({
  start: n * 100,
  rows: rows.slice(n * 100, n * 100 + 100),
}));

const scroller = useTemplateRef<HTMLElement>("scroller");
const lazy = useLazyMount({ root: scroller });
const mounted = computed(() => groups.filter((group) => lazy.has(group.start)).length);
</script>

<template>
  <div class="w-full flex flex-col gap-2">
    <span class="text-sm text-text-3 tabular-nums"
      >{{ mounted }} of {{ groups.length }} groups mounted</span
    >
    <div ref="scroller" class="panel overflow-auto font-mono text-sm" style="height: 20rem">
      <div
        v-for="group in groups"
        :key="group.start"
        :ref="lazy.observe(group.start)"
        :data-group="group.start"
        :style="lazy.has(group.start) ? undefined : { height: `${group.rows.length * 1.5}rem` }"
      >
        <template v-if="lazy.has(group.start)">
          <div
            v-for="row in group.rows"
            :key="row.seq"
            class="flex gap-3 px-3"
            style="height: 1.5rem; line-height: 1.5rem"
          >
            <span class="text-text-3">{{ row.seq }}</span>
            <span :class="row.level === 'warn' ? 'text-warning' : 'text-text-2'">{{
              row.text
            }}</span>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
