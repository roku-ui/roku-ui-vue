<script setup lang="ts">
import type { DateRange } from '@roku-ui/vue'
import { RDatePicker } from '@roku-ui/vue'
import { ref } from 'vue'

const due = ref<string | null>('2026-03-12')
const period = ref<DateRange | null>(null)
const holidays = ref<string[] | null>([])
</script>

<template>
  <!-- In a form -->
  <div class="field w-64">
    <span class="field__label">Due date</span>
    <RDatePicker v-model="due" label="Due date" placeholder="None" clear-label="Clear" wide />
  </div>
  <!-- A range, in a toolbar -->
  <RDatePicker v-model="period" mode="range" label="Period" placeholder="Any time" clear-label="Any time" />
  <!-- Several days -->
  <RDatePicker v-model="holidays" mode="multiple" label="Days off" placeholder="Days off" size="sm" />
</template>
