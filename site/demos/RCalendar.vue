<script setup lang="ts">
import type { DateRange } from "@roku-ui/vue";
import { RCalendar } from "@roku-ui/vue";
import { ref } from "vue";

const day = ref<string | null>("2026-03-12");
const trip = ref<DateRange | null>({ start: "2026-03-09", end: "2026-03-18" });

function isWeekend(date: string): boolean {
  return [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
}
</script>

<template>
  <div class="panel">
    <RCalendar v-model="day" label="Day" min="2026-01-01" :disabled-date="isWeekend" />
  </div>
  <div class="panel">
    <RCalendar v-model="trip" mode="range" label="Trip" />
  </div>
</template>
