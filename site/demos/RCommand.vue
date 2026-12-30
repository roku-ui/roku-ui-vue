<script setup lang="ts">
import type { CommandItem } from "@roku-ui/vue";
import { hotkeyLabel, RCommand, useHotkey, useToast } from "@roku-ui/vue";
import { ref } from "vue";

const open = ref(false);
const toast = useToast();

useHotkey("mod+k", () => {
  open.value = true;
});

const items: CommandItem[] = [
  {
    value: "tracks",
    label: "Tracks",
    icon: "i-jannchie-music",
    group: "Go to",
    keywords: ["songs"],
  },
  { value: "playlists", label: "Playlists", icon: "i-jannchie-list", group: "Go to" },
  {
    value: "settings",
    label: "Settings",
    icon: "i-jannchie-settings",
    group: "Go to",
    keywords: ["preferences"],
  },
  {
    value: "new",
    label: "New playlist",
    note: "Empty, to fill from the library",
    icon: "i-jannchie-plus",
    group: "Do",
    hint: "N",
  },
];
</script>

<template>
  <button
    type="button"
    class="search-trigger"
    aria-haspopup="dialog"
    aria-keyshortcuts="Control+K Meta+K"
    @click="open = true"
  >
    <span class="i-jannchie-search" aria-hidden="true" />
    <span class="search-trigger__text">Pages and actions</span>
    <kbd class="kbd" aria-hidden="true">{{ hotkeyLabel("mod+k") }}</kbd>
  </button>

  <RCommand
    v-model:open="open"
    :items="items"
    label="Search and commands"
    placeholder="Pages and actions"
    empty-label="Nothing found"
    close-label="Close"
    @select="toast.show($event.label)"
  />
</template>
