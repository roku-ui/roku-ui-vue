<script setup lang="ts">
// The search of the site: <RCommand> over its pages, components, classes and
// tokens, which search.ts puts in order. The entries are loaded the first time
// it opens.
import type { SearchFilter, SearchKind, SearchResult } from "./search";
import { RCommand } from "@roku-ui/vue";
import { computed, ref, shallowRef, watch } from "vue";
import { useRouter } from "vue-router";
import { createSearch, filters } from "./search";

const open = defineModel<boolean>("open", { required: true });

const router = useRouter();
const query = ref("");
const filter = ref<SearchFilter>("all");
const search = shallowRef<ReturnType<typeof createSearch>>();

/** A prop and a section say what they belong to instead. */
const kindNames: Partial<Record<SearchKind, string>> = {
  guide: "Guide",
  component: "Component",
  class: "Class",
  token: "Token",
  composable: "Composable",
};

function toItem(result: SearchResult) {
  return {
    value: `${result.kind} ${result.in ?? ""} ${result.name} ${result.to}`,
    label: result.name,
    note: result.line,
    hint: kindNames[result.kind] ?? result.in,
    href: router.resolve(result.to).href,
    to: result.to,
    code: !["guide", "text"].includes(result.kind),
  };
}
const items = computed(() =>
  (search.value?.(query.value, filter.value) ?? []).map((result) => toItem(result)),
);

watch(
  open,
  async (value) => {
    if (value && !search.value) {
      const entries = await import("virtual:search");
      search.value = createSearch(entries.default);
    }
  },
  { immediate: true },
);
</script>

<template>
  <RCommand
    v-model:open="open"
    v-model:query="query"
    :items="items"
    :filter="false"
    :loading="!search"
    label="Search the docs"
    placeholder="Components, classes, tokens, guides"
    empty-label="Nothing found"
    close-label="Close"
    @select="router.push($event.to)"
  >
    <template #filters>
      <button
        v-for="item in filters"
        :key="item.value"
        type="button"
        class="chip chip--sm"
        :aria-pressed="filter === item.value"
        @mousedown.prevent
        @click="filter = item.value"
      >
        {{ item.label }}
      </button>
    </template>
  </RCommand>
</template>
