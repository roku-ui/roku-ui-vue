<script setup lang="ts">
import { RDatePicker, RTimeField } from "@roku-ui/vue";
import { ref } from "vue";

const day = ref<string | null>("2026-12-18");
const start = ref<string | null>("09:30");
const opens = ref<string | null>(null);
const lap = ref<string | null>("00:04:32");
</script>

<template>
  <!-- A date and a time, side by side -->
  <span class="flex items-center gap-2">
    <RDatePicker v-model="day" label="Day" />
    <RTimeField v-model="start" label="Start time" class="w-28" />
  </span>
  <RTimeField
    v-model="opens"
    label="Opens at"
    placeholder="Time"
    locale="en-US"
    min="08:00"
    max="20:00"
    :step="15"
    class="w-32"
  />
  <!-- To the second -->
  <RTimeField v-model="lap" label="Lap" seconds class="w-32" />
</template>
