<script setup lang="ts">
// The search of the site: <RCommand> over its pages, components, classes and
// tokens, which search.ts puts in order. The entries are loaded the first time
// it opens.
import type { createSearch as CreateSearch, SearchFilter, SearchKind, SearchResult } from './search'
import { matchParts, RCommand } from '@roku-ui/vue'
import { computed, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { createSearch, filters } from './search'

const open = defineModel<boolean>('open', { required: true })

const router = useRouter()
const query = ref('')
const filter = ref<SearchFilter>('all')
const search = shallowRef<ReturnType<typeof CreateSearch>>()

const kindNames: Record<SearchKind, string> = {
  guide: 'Guide',
  component: 'Component',
  prop: 'Prop',
  class: 'Class',
  token: 'Token',
  composable: 'Composable',
  text: 'Section',
}

function toItem(result: SearchResult) {
  return {
    value: `${result.kind} ${result.in ?? ''} ${result.name} ${result.to}`,
    label: result.name,
    note: result.line,
    hint: ['prop', 'text'].includes(result.kind) ? result.in : kindNames[result.kind],
    href: router.resolve(result.to).href,
    to: result.to,
    code: !['guide', 'text'].includes(result.kind),
  }
}
const items = computed(() => (search.value?.(query.value, filter.value) ?? []).map(result => toItem(result)))

watch(open, async (value) => {
  if (value && !search.value) {
    const entries = await import('virtual:search')
    search.value = createSearch(entries.default)
  }
}, { immediate: true })
</script>

<template>
  <RCommand
    v-model:open="open"
    v-model:query="query"
    :items="items"
    :filter="false"
    :loading="!search"
    label="Search the docs"
    placeholder="dialog, date picker, .btn, --fill, 弹窗"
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
    <template #item="{ item }">
      <span class="command__main">
        <span
          class="command__name"
          :class="{ 'site-found--code': item.code }"
        ><component
          :is="part.hit ? 'mark' : 'span'"
          v-for="(part, index) in matchParts(item.label, query)"
          :key="index"
        >{{ part.text }}</component></span>
        <span class="command__note"><component
          :is="part.hit ? 'mark' : 'span'"
          v-for="(part, index) in matchParts(item.note, query)"
          :key="index"
        >{{ part.text }}</component></span>
      </span>
      <span class="command__hint">{{ item.hint }}</span>
    </template>
  </RCommand>
</template>
