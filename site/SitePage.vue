<script setup lang="ts">
// The frame of every page of the site: the sticky header with the title, and
// below 768px (where the sidebar is a drawer) the button that opens it.
import type { DocHeading } from './markdown'
import { RButton, useSidebar, vTooltip } from '@roku-ui/vue'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { pages } from './nav'
import { searchKey, searchOpen } from './search-state'

const props = defineProps<{
  title: string
  /** The Markdown file behind the page, relative to docs/: the header links to it. */
  file?: string
  /** The sections of the page, listed beside it on a wide screen. */
  headings?: DocHeading[]
}>()

const base = import.meta.env.BASE_URL
const sidebar = useSidebar()

const route = useRoute()
const index = computed(() => pages.findIndex(page => page.to === route.path))
const previous = computed(() => index.value > 0 ? pages[index.value - 1] : undefined)
const next = computed(() => index.value === -1 ? undefined : pages[index.value + 1])

// The section being read: the last one whose heading has passed under the header.
const current = ref('')
let scroller: Element | null = null

function readPlace(): void {
  if (!scroller) {
    return
  }
  const line = scroller.getBoundingClientRect().top + 96
  let found = props.headings?.[0]?.id ?? ''
  for (const heading of props.headings ?? []) {
    const el = document.querySelector(`[id="${CSS.escape(heading.id)}"]`)
    if (el && el.getBoundingClientRect().top <= line) {
      found = heading.id
    }
  }
  // At the end of the page a short section never reaches the line: the one asked for counts.
  const atEnd = scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
  const asked = decodeURIComponent(route.hash.slice(1))
  current.value = atEnd && props.headings?.some(heading => heading.id === asked) ? asked : found
}

watch(() => props.headings, async () => {
  await nextTick()
  if (!scroller) {
    scroller = document.querySelector('.shell__panel')
    scroller?.addEventListener('scroll', readPlace, { passive: true })
  }
  readPlace()
}, { immediate: true })
onBeforeUnmount(() => scroller?.removeEventListener('scroll', readPlace))
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div class="page-header__title">
        <RButton
          class="shell__menu"
          icon="i-jannchie-menu"
          label="Pages"
          size="sm"
          @click="sidebar.show"
        />
        <h1 class="page-title">
          {{ title }}
        </h1>
      </div>
      <div class="page-header__actions">
        <button
          type="button"
          class="btn btn--sm"
          aria-keyshortcuts="Control+K Meta+K"
          @click="searchOpen = true"
        >
          <span
            class="i-jannchie-search"
            aria-hidden="true"
          />
          <span class="max-md:sr-only">Search</span>
          <span class="text-text-3 text-xs max-md:hidden" aria-hidden="true">{{ searchKey }}</span>
        </button>
        <slot name="actions" />
        <a
          v-if="file"
          v-tooltip="'This page as Markdown, the way an agent reads it'"
          class="btn btn--ghost btn--sm"
          :href="`${base}docs/${file}`"
          target="_blank"
        >
          <span
            class="i-jannchie-file-text"
            aria-hidden="true"
          />
          <span class="max-md:sr-only">Markdown</span>
        </a>
      </div>
    </header>
    <div class="page-body site-body">
      <div class="site-content">
        <slot />
        <nav
          v-if="previous || next"
          class="site-turn"
          aria-label="Previous and next page"
        >
          <RouterLink
            v-if="previous"
            class="btn btn--ghost"
            :to="previous.to"
            rel="prev"
          >
            <span
              class="ri ri-chevron-left"
              aria-hidden="true"
            />
            {{ previous.label }}
          </RouterLink>
          <RouterLink
            v-if="next"
            class="btn btn--ghost ml-auto"
            :to="next.to"
            rel="next"
          >
            {{ next.label }}
            <span
              class="ri ri-chevron-right"
              aria-hidden="true"
            />
          </RouterLink>
        </nav>
      </div>
      <nav
        v-if="headings && headings.length > 1"
        class="toc"
        aria-label="On this page"
      >
        <p class="group-label">
          On this page
        </p>
        <a
          v-for="heading in headings"
          :key="heading.id"
          class="toc__link"
          :class="{ 'toc__link--sub': heading.level === 3 }"
          :href="`#${heading.id}`"
          :aria-current="current === heading.id ? 'location' : undefined"
        >{{ heading.text }}</a>
      </nav>
    </div>
  </div>
</template>
