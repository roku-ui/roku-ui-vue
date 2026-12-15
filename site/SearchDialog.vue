<script setup lang="ts">
// The search of the site: a field over the list of what it finds. Focus stays
// in the field, the arrow keys move through the list (the ARIA combobox). The
// entries are loaded the first time it opens.
import type { createSearch as CreateSearch, SearchFilter, SearchKind } from './search'
import { RDialog } from '@roku-ui/vue'
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { createSearch, filters, marked } from './search'

const open = defineModel<boolean>('open', { required: true })

const router = useRouter()
const query = ref('')
const filter = ref<SearchFilter>('all')
const active = ref(0)
const field = useTemplateRef<HTMLInputElement>('field')
const list = useTemplateRef<HTMLElement>('list')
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

const results = computed(() => search.value?.(query.value, filter.value) ?? [])

watch(open, async (value) => {
  if (!value) {
    return
  }
  // What was typed stays, selected: typing replaces it, the arrow keys go on.
  active.value = 0
  void nextTick(() => field.value?.select())
  if (!search.value) {
    const entries = await import('virtual:search')
    search.value = createSearch(entries.default)
  }
}, { immediate: true })

watch([query, filter], () => {
  active.value = 0
  list.value?.scrollTo({ top: 0 })
})

function move(step: number): void {
  const count = results.value.length
  if (count === 0) {
    return
  }
  active.value = (active.value + step + count) % count
  void nextTick(() => list.value?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' }))
}

function go(): void {
  const result = results.value[active.value]
  if (result) {
    open.value = false
    void router.push(result.to)
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.isComposing) {
    return
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    move(event.key === 'ArrowDown' ? 1 : -1)
  }
  else if (event.key === 'Enter') {
    event.preventDefault()
    go()
  }
}
</script>

<template>
  <RDialog
    v-model:open="open"
    title="Search"
    size="lg"
    close-label="Close"
  >
    <div class="search">
      <input
        ref="field"
        v-model="query"
        data-autofocus
        class="input input--lg"
        type="text"
        role="combobox"
        aria-label="Search the docs"
        aria-controls="site-search-list"
        aria-autocomplete="list"
        :aria-expanded="results.length > 0"
        :aria-activedescendant="results.length > 0 ? `site-search-${active}` : undefined"
        placeholder="dialog, date picker, .btn, --fill, 弹窗"
        autocomplete="off"
        spellcheck="false"
        @keydown="onKeydown"
      >
      <div
        class="search__filters"
        role="group"
        aria-label="Look in"
      >
        <button
          v-for="item in filters"
          :key="item.value"
          type="button"
          class="chip chip--sm"
          :aria-pressed="filter === item.value"
          @click="filter = item.value"
        >
          {{ item.label }}
        </button>
      </div>
      <div
        id="site-search-list"
        ref="list"
        class="search__list"
        role="listbox"
        aria-label="Results"
      >
        <RouterLink
          v-for="(result, index) in results"
          :id="`site-search-${index}`"
          :key="`${result.kind} ${result.in} ${result.name} ${result.to}`"
          :to="result.to"
          class="search__item"
          :class="{ 'is-active': index === active }"
          role="option"
          :aria-selected="index === active"
          tabindex="-1"
          @mousemove="active = index"
          @click="open = false"
        >
          <span class="search__main">
            <span
              class="search__name"
              :class="{ 'search__name--code': !['guide', 'text'].includes(result.kind) }"
            ><component
              :is="piece.hit ? 'mark' : 'span'"
              v-for="(piece, part) in marked(result.name, query)"
              :key="part"
            >{{ piece.text }}</component></span>
            <span class="search__line"><component
              :is="piece.hit ? 'mark' : 'span'"
              v-for="(piece, part) in marked(result.line, query)"
              :key="part"
            >{{ piece.text }}</component></span>
          </span>
          <span class="search__kind">{{ ['prop', 'text'].includes(result.kind) ? result.in : kindNames[result.kind] }}</span>
        </RouterLink>
        <p
          v-if="query.trim() && search && results.length === 0"
          class="search__empty"
        >
          Nothing found for “{{ query.trim() }}”
        </p>
      </div>
    </div>
  </RDialog>
</template>
