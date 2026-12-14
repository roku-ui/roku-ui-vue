<script setup lang="ts">
import type { SelectOption } from '@roku-ui/vue'
import { RSelect } from '@roku-ui/vue'
import { ref } from 'vue'

type Sort = 'recent' | 'title' | 'plays'

const options: SelectOption<Sort>[] = [
  { value: 'recent', label: 'Recently added' },
  { value: 'title', label: 'Title' },
  { value: 'plays', label: 'Play count', note: 'high to low' },
]
const sort = ref<Sort | null>('recent')
</script>

<template>
  <!-- In a toolbar -->
  <RSelect v-model="sort" :options="options" label="Sort by" icon="i-jannchie-sort-descending" />

  <!-- In a form, as a field -->
  <div class="field w-full">
    <span class="field__label">Sort by</span>
    <RSelect v-model="sort" :options="options" label="Sort by" wide />
  </div>
</template>
