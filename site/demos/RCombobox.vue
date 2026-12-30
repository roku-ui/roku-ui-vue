<script setup lang="ts">
import type { ComboboxOption } from "@roku-ui/vue";
import { RAvatar, RCombobox } from "@roku-ui/vue";
import { ref, watch } from "vue";

const models: ComboboxOption[] = [
  { value: "claude-fable-5-2", note: "most capable" },
  { value: "claude-opus-5-5" },
  { value: "claude-sonnet-5-5" },
  { value: "claude-haiku-5-5", note: "fastest" },
];
const model = ref("claude-opus-5-5");

const folders = ["inbox", "projects/roku", "projects/audoria", "archive/2025"];
const folder = ref("");

interface Person extends ComboboxOption {
  fans: string;
}

const everyone: Person[] = [
  { value: "101", label: "Ana Ruiz", fans: "12.4k" },
  { value: "102", label: "Ben Okafor", fans: "8,210" },
  { value: "103", label: "Ana Ruiz", fans: "96" },
  { value: "104", label: "Chen Wei", fans: "1.2m" },
];
const recent = everyone.slice(1, 3).map((person) => ({ ...person, group: "Recent" }));

const query = ref("");
const people = ref<Person[]>(recent);
const searching = ref(false);
const opened = ref<Person>();

watch(query, (text, _, onCleanup) => {
  const words = text.trim().toLowerCase();
  searching.value = words !== "";
  if (!words) {
    people.value = recent;
    return;
  }
  // Stands for the request to the server.
  const request = setTimeout(() => {
    people.value = everyone.filter((person) => person.label!.toLowerCase().includes(words));
    searching.value = false;
  }, 400);
  onCleanup(() => clearTimeout(request));
});
</script>

<template>
  <!-- In a form: any id can be typed, the known ones are offered -->
  <div class="field w-full">
    <span class="field__label">Model</span>
    <RCombobox
      v-model="model"
      :options="models"
      label="Model"
      class="font-mono"
      spellcheck="false"
    />
    <span class="field__hint">Sending to <code>{{ model || "…" }}</code></span>
  </div>

  <!-- In a toolbar: plain strings, a width of its own -->
  <RCombobox
    v-model="folder"
    :options="folders"
    label="Move to"
    placeholder="Move to…"
    size="sm"
    class="w-48"
  />

  <!-- Finds a person on the server: choosing one opens a page, so the text stays -->
  <div class="field w-full">
    <RCombobox
      v-model="query"
      :options="people"
      :filter="false"
      :loading="searching"
      label="Find a person"
      placeholder="Find a person"
      empty-label="Nobody by that name"
      icon="i-jannchie-search"
      auto-highlight
      keep-text
      open-on-focus
      @select="opened = $event"
    >
      <template #option="{ option }">
        <RAvatar :label="option.label!" size="sm" round aria-hidden="true" />
        <span class="menu__label">{{ option.label }}</span>
        <span class="menu__shortcut tabular-nums">{{ option.fans }}</span>
      </template>
    </RCombobox>
    <span class="field__hint">{{
      opened ? `Opens /people/${opened.value}` : "Nobody chosen"
    }}</span>
  </div>
</template>
