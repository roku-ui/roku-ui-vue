<script setup lang="ts">
// The frame of every page of the site: the sticky header with the title, and
// below 768px (where the sidebar is gone) the button that lists the pages.
import type { MenuItem } from '@roku-ui/vue'
import type { DocHeading } from './markdown'
import { RButton, useMenu, vTooltip } from '@roku-ui/vue'
import { useRouter } from 'vue-router'
import { nav } from './nav'

defineProps<{
  title: string
  /** The Markdown file behind the page, relative to docs/: the header links to it. */
  file?: string
  /** The sections of the page, listed beside it on a wide screen. */
  headings?: DocHeading[]
}>()

const base = import.meta.env.BASE_URL
const menu = useMenu()
const router = useRouter()

function openPages(event: MouseEvent): void {
  const items: MenuItem[] = nav.flatMap((group, index) => [
    ...(index > 0 ? [{ id: `divider-${index}`, divider: true as const }] : []),
    ...group.items.map(item => ({ id: item.to, label: item.label, onSelect: () => router.push(item.to) })),
  ])
  menu.openFromAnchor(event.currentTarget as HTMLElement, items)
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div class="page-header__title items-center!">
        <RButton
          class="md:hidden"
          icon="i-jannchie-menu"
          label="Pages"
          size="sm"
          @click="openPages"
        />
        <h1 class="page-title">
          {{ title }}
        </h1>
      </div>
      <div class="page-header__actions">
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
          Markdown
        </a>
      </div>
    </header>
    <div class="page-body site-body">
      <div class="site-content">
        <slot />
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
        >{{ heading.text }}</a>
      </nav>
    </div>
  </div>
</template>
