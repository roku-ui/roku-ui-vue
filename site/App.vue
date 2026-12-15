<script setup lang="ts">
import { hasOpenLayer, RButton, RConfirmHost, RMenuHost, RResizeHandle, RSidebar, RToastHost, useScheme } from '@roku-ui/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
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

// The panel is what scrolls: a new page starts at its top.
/** The sidebar scrolls on its own: the page that shows is brought into view there. */
function showPlace(): void {
  document.querySelector('.site-side__scroll [aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
}

const router = useRouter()
router.afterEach(async (to, from) => {
  if (to.path !== from.path && !to.hash) {
    panel.value?.scrollTo({ top: 0 })
  }
  await nextTick()
  showPlace()
})

/** Ctrl K or ⌘ K from anywhere, `/` where nothing is being typed. */
function onKeydown(event: KeyboardEvent): void {
  const command = event.ctrlKey || event.metaKey
  const typing = (event.target as Element).closest?.('input, textarea, [contenteditable]')
  const asked = event.key.toLowerCase() === 'k' ? command : event.key === '/' && !command && !typing
  if (asked && !hasOpenLayer()) {
    event.preventDefault()
    searchOpen.value = true
  }
}

onMounted(async () => {
  document.addEventListener('keydown', onKeydown)
  await router.isReady()
  await nextTick()
  showPlace()
})
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div
    class="shell shell--flush"
    :style="{ '--sidebar-w': `${sidebar}px` }"
  >
    <RSidebar
      class="site-side"
      label="Pages"
      close-label="Close"
    >
      <div class="site-side__head">
        <RouterLink
          to="/"
          class="font-medium"
        >
          Roku UI
        </RouterLink>
        <span class="chip chip--sm num">{{ version }}</span>
      </div>
      <div class="site-side__scroll">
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
      </div>
      <div class="site-side__foot">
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
        <RButton
          :icon="schemeIcon"
          :label="`Scheme: ${mode}`"
          size="sm"
          @click="cycle"
        />
      </div>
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
