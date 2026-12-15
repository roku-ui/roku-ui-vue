<script setup lang="ts">
import home from '../home.md'
import { useProse } from '../prose'
import SitePage from '../SitePage.vue'
import HomeShowcase from './HomeShowcase.vue'

const { onClick } = useProse()
document.title = 'Roku UI'
</script>

<template>
  <SitePage :title="home.title">
    <article
      class="prose"
      @click="onClick"
    >
      <!-- eslint-disable vue/no-v-html -- rendered at build time from the Markdown of this repository -->
      <div v-html="home.lead" />
      <div class="demo not-prose">
        <HomeShowcase />
      </div>
      <div v-html="home.body" />
      <!-- eslint-enable vue/no-v-html -->
    </article>
  </SitePage>
</template>
