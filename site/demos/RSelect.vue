<script setup lang="ts">
import type { SelectOption } from "@roku-ui/vue";
import { RSelect } from "@roku-ui/vue";
import { ref } from "vue";

type Sort = "recent" | "title" | "plays";

const options: SelectOption<Sort>[] = [
  { value: "recent", label: "Recently added" },
  { value: "title", label: "Title" },
  { value: "plays", label: "Play count", note: "high to low" },
];
const sort = ref<Sort | null>("recent");

// Options that name a group stand under its heading.
const models: SelectOption[] = [
  {
    value: "claude-fable-5-2",
    label: "Claude Fable 5.2",
    group: "Anthropic",
    keywords: ["claude-fable-5-2"],
  },
  { value: "claude-opus-5-5", label: "Claude Opus 5.5", group: "Anthropic" },
  { value: "claude-haiku-5-5", label: "Claude Haiku 5.5", group: "Anthropic" },
  { value: "local/small", label: "small", note: "8k", group: "On this machine" },
  { value: "local/large", label: "large", note: "32k", group: "On this machine" },
];
const model = ref<string | null>("claude-opus-5-5");
</script>

<template>
  <!-- In a toolbar -->
  <RSelect v-model="sort" :options="options" label="Sort by" icon="i-jannchie-sort-descending" />

  <!-- Under a composer: every model, by who serves it -->
  <RSelect v-model="model" :options="models" label="Model" size="sm" />

  <!-- A list too long to look through, with a field over it -->
  <RSelect
    v-model="model"
    :options="models"
    label="Model"
    search-label="Search models"
    empty-label="No match"
  />

  <!-- In a form, as a field -->
  <div class="field w-full">
    <span class="field__label">Sort by</span>
    <RSelect v-model="sort" :options="options" label="Sort by" wide />
  </div>
</template>
