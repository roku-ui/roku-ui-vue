<script setup lang="ts">
import { RResizeHandle } from "@roku-ui/vue";
import { ref } from "vue";

const width = ref(180);
const reading = ref(240);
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

  <!-- A centred column: an edge on each side, and a default that pulls the drag in -->
  <div class="flex h-36 w-full justify-center overflow-hidden rounded-lg bg-bg">
    <RResizeHandle
      v-model="reading"
      label="Reading width"
      side="end"
      :min="160"
      :max="400"
      :scale="2"
      :default-width="240"
      :snap="16"
      mirror
    />
    <div class="shrink-0 bg-surface-2 p-3 text-text-2" :style="{ width: `${reading}px` }">
      <span class="num">{{ reading }}px</span>
    </div>
    <RResizeHandle
      v-model="reading"
      label="Reading width"
      :min="160"
      :max="400"
      :scale="2"
      :default-width="240"
      :snap="16"
    />
  </div>
</template>
