<script setup lang="ts">
import type { SegmentedOption, SelectOption } from '@roku-ui/vue'
import { RDialog, RIconButton, RSegmented, RSelect, RSwitch, useToast } from '@roku-ui/vue'
import { ref } from 'vue'

type View = 'list' | 'grid'
type Sort = 'recent' | 'title' | 'plays'

const views: SegmentedOption<View>[] = [
  { value: 'list', label: 'List', icon: 'i-jannchie-list' },
  { value: 'grid', label: 'Grid', icon: 'i-jannchie-layout-grid' },
]
const sorts: SelectOption<Sort>[] = [
  { value: 'recent', label: 'Recently added' },
  { value: 'title', label: 'Title' },
  { value: 'plays', label: 'Play count' },
]

const view = ref<View | null>('list')
const sort = ref<Sort | null>('recent')
const shuffle = ref(true)
const open = ref(false)
const toast = useToast()

function create(): void {
  open.value = false
  toast.show('Created')
}
</script>

<template>
  <label class="search-field">
    <span
      class="i-jannchie-search"
      aria-hidden="true"
    />
    <input
      class="search-field__input"
      type="search"
      placeholder="Search"
    >
  </label>
  <RSegmented
    v-model="view"
    :options="views"
    label="View"
  />
  <RSelect
    v-model="sort"
    :options="sorts"
    label="Sort by"
  />
  <RIconButton
    icon="i-jannchie-refresh"
    label="Refresh"
    @click="toast.show('Up to date')"
  />
  <button
    type="button"
    class="btn btn--primary"
    @click="open = true"
  >
    <span
      class="i-jannchie-plus"
      aria-hidden="true"
    />
    New playlist
  </button>

  <RDialog
    v-model:open="open"
    title="New playlist"
    close-label="Close"
  >
    <div class="grid gap-3">
      <label class="field">
        <span class="field__label">Name</span>
        <input
          class="input"
          placeholder="Evening rotation"
        >
      </label>
      <div class="flex items-center justify-between gap-3">
        <span>Shuffle</span>
        <RSwitch
          v-model="shuffle"
          label="Shuffle"
        />
      </div>
    </div>
    <template #footer>
      <button
        type="button"
        class="btn btn--ghost"
        @click="open = false"
      >
        Cancel
      </button>
      <button
        type="button"
        class="btn btn--primary"
        @click="create"
      >
        Create
      </button>
    </template>
  </RDialog>
</template>
