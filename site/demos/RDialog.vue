<script setup lang="ts">
import { RButton, RDialog, RSegmented } from '@roku-ui/vue'
import { ref } from 'vue'

const open = ref(false)
const drawer = ref(false)
const sheet = ref(false)
const report = ref(false)
const range = ref('session')
const ranges = [
  { value: 'session', label: 'This session' },
  { value: 'month', label: '30 days' },
]
const name = ref('')

function create(): void {
  open.value = false
}
</script>

<template>
  <RButton variant="primary" @click="open = true">
    New playlist
  </RButton>
  <RButton @click="drawer = true">
    Open a drawer
  </RButton>
  <RButton @click="sheet = true">
    Open a sheet
  </RButton>
  <RButton @click="report = true">
    Open a report
  </RButton>

  <RDialog v-model:open="open" title="New playlist" close-label="Close">
    <form id="new-playlist" @submit.prevent="create">
      <label class="field">
        <span class="field__label">Name</span>
        <input v-model="name" class="input" placeholder="Evening rotation">
      </label>
    </form>
    <template #footer>
      <RButton variant="ghost" @click="open = false">
        Cancel
      </RButton>
      <RButton variant="primary" type="submit" form="new-playlist">
        Create
      </RButton>
    </template>
  </RDialog>

  <!-- A choice over the whole dialog stands in its header -->
  <RDialog v-model:open="report" title="Spend" close-label="Close" size="lg">
    <template #header>
      <RSegmented v-model="range" :options="ranges" label="Range" size="sm" />
    </template>
    <p class="dialog__text">
      {{ range === 'session' ? '$0.42 in this session' : '$18.30 in 30 days' }}
    </p>
  </RDialog>

  <!-- A drawer at the side, a sheet at the bottom -->
  <RDialog v-model:open="drawer" title="Up next" close-label="Close" placement="right" size="sm">
    <ul class="list">
      <li class="list-row">
        Aurora
      </li>
      <li class="list-row">
        Borealis
      </li>
    </ul>
  </RDialog>
  <RDialog v-model:open="sheet" title="Sort by" close-label="Close" placement="bottom" size="sm">
    <ul class="list">
      <li class="list-row">
        Recently added
      </li>
      <li class="list-row">
        Play count
      </li>
    </ul>
  </RDialog>
</template>
