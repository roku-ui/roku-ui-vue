<script setup lang="ts">
import { RIconButton } from '@roku-ui/vue'
import { ref } from 'vue'

const shuffle = ref(false)
const liked = ref(true)
</script>

<template>
  <RIconButton icon="i-jannchie-refresh" label="Refresh" />
  <RIconButton icon="i-jannchie-dots" label="More" size="sm" />
  <RIconButton icon="i-jannchie-edit" label="Rename" tone="filled" />

  <!-- A toggle: pass its state as `pressed` -->
  <RIconButton
    icon="i-jannchie-shuffle"
    label="Shuffle"
    :pressed="shuffle"
    @click="shuffle = !shuffle"
  />
  <RIconButton
    :icon="liked ? 'i-jannchie-fill-heart' : 'i-jannchie-heart'"
    label="Like"
    :pressed="liked"
    @click="liked = !liked"
  />

  <!-- The one light key of a view -->
  <RIconButton icon="i-jannchie-fill-play" label="Play" tone="primary" size="lg" round />
</template>
