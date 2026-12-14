<script setup lang="ts">
import { useToast } from '@roku-ui/vue'
import { ref } from 'vue'

const toast = useToast()
const volume = ref(40)

function louder(): void {
  volume.value = volume.value >= 100 ? 0 : volume.value + 20
  // The same key: each press replaces the toast instead of stacking another.
  toast.show({ message: `Volume ${volume.value}%`, key: 'volume' })
}

function remove(): void {
  toast.show({
    message: 'Moved to trash',
    icon: 'i-jannchie-trash',
    action: { label: 'Undo', onSelect: () => toast.show('Restored') },
  })
}
</script>

<template>
  <button type="button" class="btn" @click="toast.show('Saved')">
    Saved
  </button>
  <button
    type="button"
    class="btn"
    @click="toast.show({ message: 'Upload failed', tone: 'danger', icon: 'i-jannchie-alert-circle' })"
  >
    Failed
  </button>
  <button type="button" class="btn" @click="louder">
    Volume
  </button>
  <button type="button" class="btn" @click="remove">
    With undo
  </button>
</template>
