<script setup lang="ts">
import { RTagField } from "@roku-ui/vue";
import { ref } from "vue";

const labels = ref(["design", "review"]);
const recipients = ref<string[]>([]);
</script>

<template>
  <div class="grid w-80 gap-3">
    <RTagField
      v-model="labels"
      label="Labels"
      remove-label="Remove"
      placeholder="Add a label"
      :options="['bug', 'design', 'docs', 'performance', 'review']"
    />
    <RTagField
      v-model="recipients"
      label="Recipients"
      remove-label="Remove"
      placeholder="Addresses, separated by commas"
      :validate="(value) => value.includes('@')"
    />
  </div>
</template>
