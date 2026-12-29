<script setup lang="ts">
import type { SelectOption } from "@roku-ui/vue";
import { RMultiSelect } from "@roku-ui/vue";
import { ref } from "vue";

const agents: SelectOption[] = [
  { value: "claude", label: "Claude Code" },
  { value: "codex", label: "Codex" },
  { value: "gemini", label: "Gemini", note: "beta" },
];
const agent = ref<string[]>([]);

const models: SelectOption[] = [
  "claude-fable-5-2",
  "claude-opus-5-5",
  "claude-sonnet-5-5",
  "claude-haiku-5-5",
  "gpt-5.2",
  "gpt-5.2-mini",
  "gemini-3-pro",
  "gemini-3-flash",
  "deepseek-v4",
  "qwen-max",
].map((id) => ({ value: id, label: id }));
const model = ref<string[]>(["claude-opus-5-5", "gpt-5.2"]);
</script>

<template>
  <!-- A filter of a toolbar: a few options -->
  <RMultiSelect
    v-model="agent"
    :options="agents"
    label="Agent"
    placeholder="Agent"
    clear-label="Clear"
  />

  <!-- A long list: a field to narrow it, and words of the app's own on the button -->
  <RMultiSelect
    v-model="model"
    :options="models"
    label="Model"
    placeholder="Model"
    :summary="(chosen) => `${chosen.length} models`"
    search-label="Search models"
    empty-label="No model matches"
    clear-label="Clear"
  />
</template>
