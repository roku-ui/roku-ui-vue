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
      <div v-html="home.lead" />
      <div class="demo not-prose">
        <HomeShowcase />
      </div>
      <div v-html="home.body" />
    </article>
  </SitePage>
</template>
