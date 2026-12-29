<script setup lang="ts">
import type { MenuItem } from "@roku-ui/vue";
import { RButton, useMenu, useToast } from "@roku-ui/vue";

interface Track {
  id: number;
  title: string;
  artist: string;
  duration: string;
}

const tracks: Track[] = [
  { id: 1, title: "Low tide", artist: "Marrow & Kin", duration: "3:42" },
  { id: 2, title: "Paper lanterns", artist: "Odessa Field", duration: "4:05" },
  { id: 3, title: "Northbound", artist: "The Quiet Hours", duration: "5:16" },
];

const menu = useMenu();
const toast = useToast();

function playlist(track: Track, name: string): MenuItem {
  return { id: name, label: name, onSelect: () => toast.show(`Added "${track.title}" to ${name}`) };
}

async function loadPlaylists(track: Track): Promise<MenuItem[]> {
  await new Promise((resolve) => setTimeout(resolve, 400));
  return [
    ...["Evening rotation", "Long drives"].map((name) => playlist(track, name)),
    {
      id: "archive",
      label: "Archive",
      submenu: ["Summer 2024", "Winter 2023"].map((name) => playlist(track, name)),
    },
  ];
}

function actions(track: Track): MenuItem[] {
  return [
    {
      id: "next",
      label: "Play next",
      icon: "i-jannchie-plus",
      shortcut: "Q",
      onSelect: () => toast.show(`"${track.title}" plays next`),
    },
    {
      id: "add",
      label: "Add to playlist",
      icon: "i-jannchie-list",
      submenu: () => loadPlaylists(track),
    },
    { id: "share", label: "Share", icon: "i-jannchie-share", disabled: true },
    { id: "divider", divider: true },
    {
      id: "delete",
      label: "Delete",
      icon: "i-jannchie-trash",
      danger: true,
      onSelect: () => toast.show(`Deleted "${track.title}"`),
    },
  ];
}
</script>

<template>
  <ul class="list w-full">
    <li
      v-for="track in tracks"
      :key="track.id"
      class="list-row"
      @contextmenu="menu.openFromEvent($event, actions(track))"
    >
      <span class="list-row__media">
        <span class="i-jannchie-music" aria-hidden="true" />
      </span>
      <div class="list-row__main">
        <p class="list-row__title">
          {{ track.title }}
        </p>
        <p class="list-row__sub">
          {{ track.artist }}
        </p>
      </div>
      <!-- Whatever the context menu offers is also reachable without a right click. -->
      <div class="list-row__actions">
        <RButton
          icon="i-jannchie-dots"
          label="More"
          size="sm"
          @click="menu.openFromAnchor($event.currentTarget as HTMLElement, actions(track))"
        />
      </div>
      <span class="list-row__meta num">{{ track.duration }}</span>
    </li>
  </ul>
</template>
