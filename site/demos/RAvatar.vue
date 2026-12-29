<script setup lang="ts">
import { RAvatar } from "@roku-ui/vue";

const picture =
  "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 fill=%22%23708090%22/%3E%3Ccircle cx=%2216%22 cy=%2212%22 r=%226%22 fill=%22%23fff%22/%3E%3Ccircle cx=%2216%22 cy=%2230%22 r=%2211%22 fill=%22%23fff%22/%3E%3C/svg%3E";
</script>

<template>
  <RAvatar label="Ana" :src="picture" round />
  <!-- No picture, or one that fails to load -->
  <RAvatar label="Ben" src="/missing.png" round />
  <RAvatar label="Workspace" size="lg">
    <span class="i-jannchie-folder" aria-hidden="true" />
  </RAvatar>
</template>
