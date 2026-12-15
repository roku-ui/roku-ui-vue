<script setup lang="ts">
import { RButton, RConfirmHost, RMenuHost, RResizeHandle, RSidebar, RToastHost, useScheme } from '@roku-ui/vue'
import { computed, ref } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { nav, version } from './nav'

const { mode, cycle } = useScheme()
const sidebar = ref(232)
const panel = ref<HTMLElement | null>(null)

const schemeIcon = computed(() => ({
  system: 'i-jannchie-monitor',
  light: 'i-jannchie-sun',
  dark: 'i-jannchie-moon',
})[mode.value])

// The panel is what scrolls: a new page starts at its top.
useRouter().afterEach((to, from) => {
  if (to.path !== from.path && !to.hash) {
    panel.value?.scrollTo({ top: 0 })
  }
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
      <div class="flex items-center justify-between gap-2 px-2 pb-2 pt-1.5">
        <RouterLink
          to="/"
          class="font-medium"
        >
          Roku UI
        </RouterLink>
        <span class="chip chip--sm num">{{ version }}</span>
      </div>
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
      <div class="mt-auto flex items-center justify-between px-1">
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

  <RToastHost />
  <RMenuHost empty-label="Nothing here" />
  <RConfirmHost
    confirm-label="Confirm"
    cancel-label="Cancel"
  />
</template>
