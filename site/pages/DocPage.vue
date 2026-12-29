<script setup lang="ts">
// A page of Markdown from docs/. A component page also runs its demo, the
// same file its example was copied from, between the opening paragraphs and
// the sections; a page written by hand runs each of its examples
// (site/examples/<Name>.vue) where its markers are, above its code.
import type { Component } from 'vue'
import type { Doc } from '../markdown'
import { nextTick, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useProse } from '../prose'
import SitePage from '../SitePage.vue'

const props = defineProps<{ file: string }>()

const docs = import.meta.glob<Doc>('../../packages/vue/docs/**/*.md', { import: 'default' })
const demos = import.meta.glob<Component>('../demos/*.vue', { import: 'default' })
const exampleFiles = import.meta.glob<Component>('../examples/*.vue', { import: 'default' })

const route = useRoute()
const doc = shallowRef<Doc | null>(null)
const demo = shallowRef<Component | null>(null)
const examples = shallowRef<Array<{ name: string, component: Component }>>([])
const { onClick, showHash } = useProse()

watch(() => props.file, async (file) => {
  const name = file.match(/^components\/(\w+)\.md$/)?.[1]
  const loaded = await docs[`../../packages/vue/docs/${file}`]?.()
  const [loadedDemo, ...loadedExamples] = await Promise.all([
    name ? demos[`../demos/${name}.vue`]?.() : undefined,
    ...(loaded?.examples ?? []).map(example => exampleFiles[`../examples/${example}.vue`]?.()),
  ])
  // Another page was asked for while this one loaded.
  if (file !== props.file) {
    return
  }
  doc.value = loaded ?? null
  demo.value = loadedDemo ?? null
  examples.value = (loaded?.examples ?? []).flatMap((example, index) => {
    const component = loadedExamples[index]
    return component ? [{ name: example, component }] : []
  })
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
      :key="file"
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
      <Teleport
        v-for="example in examples"
        :key="example.name"
        :to="`[data-example='${example.name}']`"
        defer
      >
        <component :is="example.component" />
      </Teleport>
    </article>
  </SitePage>
</template>
