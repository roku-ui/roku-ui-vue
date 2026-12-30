<script setup lang="ts">
import { RNumberField } from "@roku-ui/vue";
import { ref } from "vue";

const port = ref<number | null>(8080);
const copies = ref<number | null>(1);
const threshold = ref<number | null>(0.5);
const timeout = ref<number | null>(300);
</script>

<template>
  <RNumberField v-model="port" label="Port" :min="1" :max="65535" class="w-24" />
  <RNumberField
    v-model="copies"
    label="Copies"
    :min="1"
    :max="20"
    decrease-label="One fewer"
    increase-label="One more"
    class="w-28"
  />
  <RNumberField v-model="threshold" label="Threshold" :min="0" :max="1" :step="0.05" class="w-24" />
  <RNumberField
    v-model="timeout"
    label="Timeout"
    unit="ms"
    :min="0"
    :step="50"
    decrease-label="Shorter"
    increase-label="Longer"
    class="w-40"
  />
</template>
