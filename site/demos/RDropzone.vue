<script setup lang="ts">
import { RDropzone, useToast } from "@roku-ui/vue";
import { ref } from "vue";

const toast = useToast();
const names = ref<string[]>([]);

function add(files: File[]): void {
  names.value.push(...files.map((file) => file.name));
}

function refuse(files: File[]): void {
  toast.show({ message: `${files.length} skipped: not an image`, tone: "danger" });
}
</script>

<template>
  <RDropzone
    v-slot="{ over }"
    label="Add images"
    accept="image/*"
    multiple
    class="w-full"
    @files="add"
    @rejected="refuse"
  >
    <span class="i-jannchie-upload" aria-hidden="true" />
    {{ over ? "Drop to add" : "Drop images here, or press to choose" }}
  </RDropzone>
  <ul v-if="names.length > 0" class="list w-full">
    <li v-for="name in names" :key="name" class="list-row">
      {{ name }}
    </li>
  </ul>
</template>
