<script setup lang="ts">
import { RPagination } from "@roku-ui/vue";
import { ref } from "vue";

const page = ref(5);
const short = ref(1);
</script>

<template>
  <RPagination
    v-model="page"
    :count="20"
    label="Pages of results"
    previous-label="Previous page"
    next-label="Next page"
  />
  <!-- Under a table in a card -->
  <RPagination v-model="short" :count="4" label="Pages of runs" size="sm" />
</template>
