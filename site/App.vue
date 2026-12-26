<script setup lang="ts">
import type { SelectOption } from '@roku-ui/vue'
import { RButton, RConfirmHost, RMenuHost, RResizeHandle, RSelect, RSidebar, RToastHost, useHotkey, useScheme } from '@roku-ui/vue'
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { nav, version } from './nav'
import { searchOpen } from './search-state'
import SearchDialog from './SearchDialog.vue'

const { mode, cycle } = useScheme()
const sidebar = ref(232)
const panel = ref<HTMLElement | null>(null)

const schemeIcon = computed(() => ({
  system: 'i-jannchie-monitor',
  light: 'i-jannchie-sun',
  dark: 'i-jannchie-moon',
})[mode.value])

// The accent of the site, to see the presets on every page.
const accents: SelectOption<string>[] = ['neutral', 'blue', 'violet', 'teal', 'green', 'orange', 'rose'].map(name => ({ value: name, label: name }))
const accentKey = 'roku:docs:accent'
const accent = ref<string | null>(localStorage.getItem(accentKey) ?? 'neutral')
watch(accent, (name) => {
  if (name && name !== 'neutral') {
    document.documentElement.dataset.accent = name
    localStorage.setItem(accentKey, name)
  }
  else {
    delete document.documentElement.dataset.accent
    localStorage.removeItem(accentKey)
  }
}, { immediate: true })

// The panel is what scrolls: a new page starts at its top.
/** The sidebar scrolls on its own: the page that shows is brought into view there. */
function showPlace(): void {
  document.querySelector('.shell__scroll [aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
}

const router = useRouter()
router.afterEach(async (to, from) => {
  if (to.path !== from.path && !to.hash) {
    panel.value?.scrollTo({ top: 0 })
  }
  await nextTick()
  showPlace()
})

// Ctrl K or ⌘ K from anywhere, `/` where nothing is being typed.
useHotkey(['mod+k', '/'], () => {
  searchOpen.value = true
})
</script>

<template>
  <div
    class="shell shell--flush"
    :style="{ '--sidebar-w': `${sidebar}px` }"
  >
    <RSidebar
      label="Pages"
      close-label="Close"
    >
      <template #header>
        <RouterLink
          to="/"
          class="font-medium"
        >
          Roku UI
        </RouterLink>
        <span class="chip chip--sm num">{{ version }}</span>
      </template>
      <nav
        v-for="group in nav"
        :key="group.label"
        class="flex flex-col gap-px pb-3"
        :aria-label="group.label"
      >
        <p class="group-label px-2 pb-1">
          {{ group.label }}
        </p>
        <RouterLink
          v-for="item in group.items"
          :key="item.to"
          :to="item.to"
          class="btn btn--ghost btn--sm justify-start"
        >
          {{ item.label }}
        </RouterLink>
      </nav>
      <template #footer>
        <a
          class="btn btn--ghost btn--sm"
          href="https://github.com/roku-ui/roku-ui-vue"
          target="_blank"
          rel="noreferrer"
        >
          <span
            class="i-jannchie-github"
            aria-hidden="true"
          />
          GitHub
        </a>
        <RSelect
          v-model="accent"
          :options="accents"
          label="Accent"
          size="sm"
          class="min-w-0 flex-1"
        />
        <RButton
          :icon="schemeIcon"
          :label="`Scheme: ${mode}`"
          size="sm"
          @click="cycle"
        />
      </template>
    </RSidebar>
    <RResizeHandle
      v-model="sidebar"
      label="Sidebar width"
      :min="184"
      :max="360"
      storage-key="roku:docs:sidebar"
    />
    <main
      ref="panel"
      class="shell__panel"
    >
      <RouterView />
    </main>
  </div>

  <SearchDialog v-model:open="searchOpen" />
  <RToastHost />
  <RMenuHost empty-label="Nothing here" />
  <RConfirmHost
    confirm-label="Confirm"
    cancel-label="Cancel"
  />
</template>
