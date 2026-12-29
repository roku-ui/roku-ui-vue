<script setup lang="ts">
import { RRating } from "@roku-ui/vue";
import { ref } from "vue";

const mine = ref(3);
const exact = ref(3.5);
</script>

<template>
  <RRating v-model="mine" label="Your rating" />
  <RRating v-model="exact" label="Your rating" half size="lg" />
  <!-- Someone else's, in a row -->
  <span class="flex items-center gap-2">
    <RRating :model-value="4.3" label="Average rating" readonly size="sm" />
    <span class="num text-text-2">4.3</span>
  </span>
</template>
