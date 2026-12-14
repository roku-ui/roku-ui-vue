<script setup lang="ts">
import { RResizeHandle } from '@roku-ui/vue'
import { ref } from 'vue'

const width = ref(180)
</script>

<template>
  <div class="flex h-36 w-full overflow-hidden rounded-lg bg-bg">
    <div class="shrink-0 p-3 text-text-2" :style="{ width: `${width}px` }">
      <span class="num">{{ width }}px</span>
    </div>
    <RResizeHandle v-model="width" label="Pane width" :min="120" :max="320" />
    <div class="min-w-0 flex-1 bg-surface-2 p-3 text-text-2">
      Drag the edge, or focus it and use the arrow keys
    </div>
  </div>
</template>
