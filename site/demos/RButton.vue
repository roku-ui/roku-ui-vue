<script setup lang="ts">
import { RButton } from '@roku-ui/vue'
import { ref } from 'vue'

const shuffle = ref(false)
const saving = ref(false)

function save(): void {
  saving.value = true
  setTimeout(() => (saving.value = false), 1500)
}
</script>

<template>
  <!-- With text: the main action, a quiet one, one beside others, one that destroys -->
  <RButton variant="primary" :loading="saving" @click="save">
    Save
  </RButton>
  <RButton icon="i-jannchie-upload">
    Import
  </RButton>
  <RButton variant="ghost">
    Cancel
  </RButton>
  <RButton variant="danger" size="sm">
    Delete
  </RButton>

  <!-- An icon alone: `label` names it -->
  <RButton icon="i-jannchie-refresh" label="Refresh" />
  <RButton icon="i-jannchie-edit" label="Rename" variant="secondary" />
  <RButton
    icon="i-jannchie-shuffle"
    label="Shuffle"
    :pressed="shuffle"
    @click="shuffle = !shuffle"
  />
  <RButton icon="i-jannchie-fill-play" label="Play" variant="primary" size="lg" round />

  <!-- Copies, and shows a tick for a moment -->
  <RButton copy="pnpm add @roku-ui/vue" label="Copy" copied-label="Copied" size="sm" />
  <RButton copy="https://roku-ui.jannchie.workers.dev" variant="ghost" size="sm">
    Copy link
  </RButton>
</template>
