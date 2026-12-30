<script setup lang="ts">
import { RColorField } from "@roku-ui/vue";
import { ref } from "vue";

const accent = ref("#4f8fe6");
const label = ref("");
</script>

<template>
  <RColorField v-model="accent" label="Accent" class="w-36" />
  <RColorField v-model="label" label="Label" placeholder="None" class="w-36" />
  <span class="flex items-center gap-2">
    <span class="swatch" :style="{ background: accent }" aria-hidden="true" />
    Preview
  </span>
</template>
