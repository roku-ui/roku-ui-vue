<script setup lang="ts">
import { RDialog } from '@roku-ui/vue'
import { ref } from 'vue'

const open = ref(false)
const name = ref('')

function create(): void {
  open.value = false
}
</script>

<template>
  <button type="button" class="btn btn--primary" @click="open = true">
    New playlist
  </button>

  <RDialog v-model:open="open" title="New playlist" close-label="Close">
    <form id="new-playlist" @submit.prevent="create">
      <label class="field">
        <span class="field__label">Name</span>
        <input v-model="name" class="input" placeholder="Evening rotation">
      </label>
    </form>
    <template #footer>
      <button type="button" class="btn btn--ghost" @click="open = false">
        Cancel
      </button>
      <button type="submit" form="new-playlist" class="btn btn--primary">
        Create
      </button>
    </template>
  </RDialog>
</template>
