<script setup lang="ts">
import { RouterLink } from 'vue-router'
import SitePage from '../SitePage.vue'
</script>

<template>
  <SitePage title="Not found">
    <div class="empty-state">
      <span class="empty-icon"><span
        class="i-jannchie-file-text"
        aria-hidden="true"
      /></span>
      <p class="empty-title">
        No such page
      </p>
      <p class="empty-text">
        It may have moved with a new version.
      </p>
      <RouterLink
        to="/"
        class="btn"
      >
        Overview
      </RouterLink>
    </div>
  </SitePage>
</template>
