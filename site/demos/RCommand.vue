<script setup lang="ts">
import type { CommandItem } from '@roku-ui/vue'
import { RButton, RCommand, useToast } from '@roku-ui/vue'
import { ref } from 'vue'

const open = ref(false)
const toast = useToast()

const items: CommandItem[] = [
  { value: 'tracks', label: 'Tracks', icon: 'i-jannchie-music', group: 'Go to', keywords: ['songs', '曲目'] },
  { value: 'playlists', label: 'Playlists', icon: 'i-jannchie-list', group: 'Go to' },
  { value: 'settings', label: 'Settings', icon: 'i-jannchie-settings', group: 'Go to', keywords: ['preferences'] },
  { value: 'new', label: 'New playlist', note: 'Empty, to fill from the library', icon: 'i-jannchie-plus', group: 'Do', hint: 'N' },
]
</script>

<template>
  <RButton icon="i-jannchie-search" @click="open = true">
    Search
  </RButton>

  <RCommand
    v-model:open="open"
    :items="items"
    label="Search and commands"
    placeholder="Pages and actions"
    empty-label="Nothing found"
    close-label="Close"
    @select="toast.show($event.label)"
  />
</template>
