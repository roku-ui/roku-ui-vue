<script setup lang="ts">
import { RButton, RSidebar } from "@roku-ui/vue";
import { ref } from "vue";

const pages = [
  { id: "library", label: "Library", icon: "i-jannchie-music" },
  { id: "playlists", label: "Playlists", icon: "i-jannchie-list" },
  { id: "settings", label: "Settings", icon: "i-jannchie-settings" },
];
const page = ref("library");
// A shell inside a page needs a drawer of its own; an app uses useSidebar().
const open = ref(false);
</script>

<template>
  <div class="shell relative h-64 w-full overflow-hidden rounded-lg">
    <RSidebar v-slot="{ close }" v-model:open="open" label="Navigation" close-label="Close">
      <p class="group-label px-2 pb-1 pt-1.5">Library</p>
      <nav class="flex flex-col gap-px">
        <RButton
          v-for="item in pages"
          :key="item.id"
          variant="ghost"
          class="justify-start"
          :aria-current="page === item.id ? 'page' : undefined"
          @click="
            page = item.id;
            close();
          "
        >
          <span :class="item.icon" aria-hidden="true" />
          {{ item.label }}
        </RButton>
      </nav>
    </RSidebar>
    <main class="shell__panel">
      <div class="page">
        <header class="page-header">
          <div class="page-header__title">
            <RButton
              class="shell__menu"
              icon="i-jannchie-menu"
              label="Menu"
              size="sm"
              @click="open = true"
            />
            <h1 class="page-title capitalize">
              {{ page }}
            </h1>
          </div>
        </header>
        <div class="page-body text-text-2">
          Narrow the window below 768px: the sidebar goes, and the button opens it as a drawer
        </div>
      </div>
    </main>
  </div>
</template>
