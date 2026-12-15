<script setup lang="ts">
import { RButton, RDialog } from '@roku-ui/vue'
import { ref } from 'vue'

const open = ref(false)
const drawer = ref(false)
const sheet = ref(false)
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
