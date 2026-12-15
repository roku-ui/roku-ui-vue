<script setup lang="ts">
// A page of Markdown from docs/. A component page also runs its demo, the
// same file its example was copied from, between the opening paragraphs and
// the sections.
import type { Component } from 'vue'
import type { Doc } from '../markdown'
import { nextTick, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useProse } from '../prose'
import SitePage from '../SitePage.vue'

const props = defineProps<{ file: string }>()

const docs = import.meta.glob<Doc>('../../docs/**/*.md', { import: 'default' })
const demos = import.meta.glob<Component>('../demos/*.vue', { import: 'default' })

const route = useRoute()
const doc = shallowRef<Doc | null>(null)
const demo = shallowRef<Component | null>(null)
const { onClick, showHash } = useProse()

watch(() => props.file, async (file) => {
  const name = file.match(/^components\/(\w+)\.md$/)?.[1]
  const [loaded, loadedDemo] = await Promise.all([
    docs[`../../docs/${file}`]?.(),
    name ? demos[`../demos/${name}.vue`]?.() : undefined,
  ])
  // Another page was asked for while this one loaded.
  if (file !== props.file) {
    return
  }
  doc.value = loaded ?? null
  demo.value = loadedDemo ?? null
  document.title = loaded ? `${loaded.title} · Roku UI` : 'Roku UI'
  await nextTick()
  showHash(route.hash)
}, { immediate: true })

watch(() => route.hash, showHash)
</script>

<template>
  <SitePage
    v-if="doc"
    :title="doc.title"
    :file="file"
    :headings="doc.headings"
  >
    <article
      class="prose"
      @click="onClick"
    >
      <!-- eslint-disable vue/no-v-html -- rendered at build time from the Markdown of this repository -->
      <div v-html="doc.lead" />
      <div
        v-if="demo"
        class="demo not-prose"
      >
        <component :is="demo" />
      </div>
      <div v-html="doc.body" />
      <!-- eslint-enable vue/no-v-html -->
    </article>
  </SitePage>
</template>
