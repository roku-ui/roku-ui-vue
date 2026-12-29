<script setup lang="ts">
import type { DatePreset, DateRange } from "@roku-ui/vue";
import { RDatePicker } from "@roku-ui/vue";
import { ref } from "vue";

const due = ref<string | null>("2026-03-12");
const period = ref<DateRange | null>(null);
const presets: DatePreset<"range">[] = [7, 30, 90].map((days) => ({
  label: `Last ${days} days`,
  value: () => lastDays(days),
}));
const month = ref<string | null>(null);
const holidays = ref<string[] | null>([]);

/** A day by the user's calendar, so many days ago. */
function day(ago: number): string {
  const date = new Date();
  date.setDate(date.getDate() - ago);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function lastDays(count: number): DateRange {
  return { start: day(count - 1), end: day(0) };
}
</script>

<template>
  <!-- In a form -->
  <div class="field w-64">
    <span class="field__label">Due date</span>
    <RDatePicker v-model="due" label="Due date" placeholder="None" clear-label="Clear" wide />
  </div>
  <!-- A range, in a toolbar -->
  <RDatePicker
    v-model="period"
    mode="range"
    :presets="presets"
    label="Period"
    placeholder="Any time"
    clear-label="Any time"
  />
  <!-- A whole month -->
  <RDatePicker v-model="month" unit="month" label="Month" placeholder="Month" />
  <!-- Several days -->
  <RDatePicker
    v-model="holidays"
    mode="multiple"
    label="Days off"
    placeholder="Days off"
    size="sm"
  />
</template>
