<script setup lang="ts">
import { RButton, useConfirm, useToast } from '@roku-ui/vue'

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
  <RButton @click="publish">
    Publish
  </RButton>
  <RButton variant="danger" @click="remove">
    Delete
  </RButton>
</template>
