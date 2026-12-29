<script setup lang="ts">
import type { ComboboxOption } from "@roku-ui/vue";
import { RCombobox } from "@roku-ui/vue";
import { ref } from "vue";

const models: ComboboxOption[] = [
  { value: "claude-fable-5-2", note: "most capable" },
  { value: "claude-opus-5-5" },
  { value: "claude-sonnet-5-5" },
  { value: "claude-haiku-5-5", note: "fastest" },
];
const model = ref("claude-opus-5-5");

const folders = ["inbox", "projects/roku", "projects/audoria", "archive/2025"];
const folder = ref("");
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
</template>
