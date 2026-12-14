<script setup lang="ts">
import { useConfirm, useToast } from '@roku-ui/vue'

const { confirm } = useConfirm()
const toast = useToast()

async function publish(): Promise<void> {
  const yes = await confirm({
    title: 'Publish this playlist?',
    message: 'Anyone with the link can listen.',
    confirmLabel: 'Publish',
  })
  if (yes) {
    toast.show('Published')
  }
}

async function remove(): Promise<void> {
  const yes = await confirm({
    title: 'Delete this playlist?',
    message: 'Its tracks stay in the library.',
    confirmLabel: 'Delete',
    danger: true,
  })
  if (yes) {
    toast.show('Deleted')
  }
}
</script>

<template>
  <button type="button" class="btn" @click="publish">
    Publish
  </button>
  <button type="button" class="btn btn--danger" @click="remove">
    Delete
  </button>
</template>
