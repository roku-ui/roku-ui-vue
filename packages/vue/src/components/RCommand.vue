<script setup lang="ts" generic="T extends CommandItem">
// A search over the page, opened by a key: pages to go to, things to open,
// actions to run. A field, and under it the list of what it finds. To choose
// the value of a field use <RSelect> or <RCombobox>. Renders a
// .dialog.command on an .overlay-backdrop (components.css).
//
// It finds among the `items` it is given (matchScore: names, abbreviations,
// `keywords`, one wrong letter). For a search on a server, or an order of your
// own, turn `filter` off, bind `v-model:query` and pass the items to show.
//
// Keyboard follows the ARIA combobox: focus stays in the field, the arrow keys
// move through the list, Enter chooses, Esc closes. What was typed is kept,
// and selected when it opens again.
import type { IconSource } from '../utils/icon'
import { computed, h, nextTick, ref, useId, watch } from 'vue'
import { matchParts, matchScore } from '../composables/match'
import { vTooltip } from '../composables/tooltip'
import { IconGlyph } from '../utils/icon'
import { createCompositionGuard } from '../utils/ime'
import { useModal } from '../utils/modal'
import { groupStarts, nextEnabled, revealOption } from '../utils/options'

export interface CommandItem {
  /** What tells it from the others. */
  value: string
  label: string
  /** The label is written in code: a class, a command. It is set in the monospace font. */
  code?: boolean
  /** A quiet line under the label. It is searched too. */
  note?: string
  /** At the far edge: what kind of thing it is, its shortcut. */
  hint?: string
  /** An icon, a class or a component, shown before the label. */
  icon?: IconSource
  /** The heading it stands under. */
  group?: string
  /** Other words it is found by. */
  keywords?: readonly string[]
  /** The address, for one that is a page: it is a link then, and can be opened in a new tab. */
  href?: string
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  /** What can be found, in the order shown while nothing is typed. */
  items: readonly T[]
  /** What it is, for a screen reader: "Search and commands". */
  label: string
  /** Shown in the empty field. */
  placeholder?: string
  /** Shown when nothing is found. Without it the list is left empty. */
  emptyLabel?: string
  /** Name of the close button, in the user's language. Without it there is none, and a phone, which has no Esc, closes it by a press beside it. */
  closeLabel?: string
  /** Finds and orders the items by what is typed. Turn it off when `items` already are the answer to `query`. */
  filter?: boolean
  /** More is on its way: a spinner shows in the field, and `emptyLabel` waits. */
  loading?: boolean
}>(), {
  filter: true,
})

const emit = defineEmits<{
  /** An item was chosen. It has closed: go there, or run it. */
  select: [item: T]
}>()

defineSlots<{
  /** Between the field and the list: chips that narrow the search. Prevent their mousedown, and focus stays in the field. */
  filters?: () => unknown
  /** The inside of an item, in place of its icon, label, note and hint. */
  item?: (props: { item: T, query: string, active: boolean }) => unknown
  /** Under the list: what the keys do. */
  footer?: () => unknown
}>()

/** Whether it is showing. */
const open = defineModel<boolean>('open', { required: true })
/** What is typed. Bind it to search elsewhere. */
const query = defineModel<string>('query', { default: '' })

const id = useId()
const panel = ref<HTMLElement>()
const field = ref<HTMLInputElement>()
const list = ref<HTMLElement>()
const active = ref(0)
const isOpen = computed(() => open.value)
const ime = createCompositionGuard()

/** A text with what the query found in it marked. */
function Marked({ text }: { text: string }) {
  return matchParts(text, query.value).map(part => part.hit ? h('mark', part.text) : part.text)
}
Marked.props = ['text']

/** Best first, with the items of a group together, where its best one stands. */
const shown = computed<readonly T[]>(() => {
  if (!props.filter || !query.value.trim()) {
    return props.items
  }
  const found = props.items
    .map(item => ({ item, score: matchScore(query.value, { name: item.label, keywords: item.keywords, in: `${item.group ?? ''} ${item.hint ?? ''}`, text: item.note }) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score)
  const groups = new Map<string | undefined, T[]>()
  for (const { item } of found) {
    const group = groups.get(item.group)
    if (group) {
      group.push(item)
    }
    else {
      groups.set(item.group, [item])
    }
  }
  return [...groups.values()].flat()
})
const starts = computed(() => groupStarts(shown.value))

const { onKeydown: trapTab } = useModal(isOpen, panel, { initialFocus: () => field.value })

function toFirst(): void {
  active.value = nextEnabled(shown.value, -1, 1)
  list.value?.scrollTo?.({ top: 0 })
}

watch(isOpen, (value) => {
  if (value) {
    toFirst()
    // After the focus trap has put focus in the field.
    void nextTick(() => nextTick(() => field.value?.select()))
  }
}, { immediate: true })
watch(query, toFirst, { flush: 'post' })
// More items arrived, or others: the place in the list is kept where it can be.
watch(shown, () => {
  if (!shown.value[active.value] || shown.value[active.value]!.disabled) {
    active.value = nextEnabled(shown.value, -1, 1)
  }
}, { flush: 'post' })

function move(step: 1 | -1): void {
  active.value = nextEnabled(shown.value, active.value === -1 && step === -1 ? 0 : active.value, step)
  void nextTick(() => revealOption(`${id}-${active.value}`))
}

function close(): void {
  open.value = false
}

function choose(item: T | undefined): void {
  if (item && !item.disabled) {
    close()
    emit('select', item)
  }
}

/** A link opens in a new tab as anywhere else; a plain press is a choice. */
function onItemClick(event: MouseEvent, item: T): void {
  if (item.href && (event.ctrlKey || event.metaKey || event.shiftKey)) {
    return
  }
  event.preventDefault()
  choose(item)
}

function onFieldKeydown(event: KeyboardEvent): void {
  // Enter and the arrows belong to an input method while it composes.
  if (ime.composing(event)) {
    return
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    move(event.key === 'ArrowDown' ? 1 : -1)
  }
  else if (event.key === 'Enter') {
    event.preventDefault()
    choose(shown.value[active.value])
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && !ime.composing(event)) {
    event.stopPropagation()
    event.preventDefault()
    close()
    return
  }
  trapTab(event)
}

function onBackdropPress(event: MouseEvent): void {
  if (event.target === event.currentTarget) {
    close()
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="overlay">
      <div
        v-if="open"
        class="overlay-backdrop overlay-backdrop--top"
        @mousedown="onBackdropPress"
      >
        <div
          ref="panel"
          class="dialog command"
          role="dialog"
          aria-modal="true"
          :aria-label="label"
          tabindex="-1"
          @keydown="onKeydown"
        >
          <div class="command__field">
            <span
              class="ri ri-search"
              aria-hidden="true"
            />
            <input
              ref="field"
              v-model="query"
              class="command__input"
              type="text"
              role="combobox"
              aria-autocomplete="list"
              :aria-label="label"
              :aria-controls="`${id}-list`"
              :aria-expanded="shown.length > 0"
              :aria-activedescendant="shown[active] ? `${id}-${active}` : undefined"
              :placeholder="placeholder"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              enterkeyhint="go"
              @compositionstart="ime.start"
              @compositionend="ime.end"
              @keydown="onFieldKeydown"
            >
            <span
              v-if="loading"
              class="spinner"
              aria-hidden="true"
            />
            <button
              v-if="closeLabel"
              v-tooltip="closeLabel"
              type="button"
              class="icon-btn icon-btn--sm"
              :aria-label="closeLabel"
              @click="close"
            >
              <span
                class="ri ri-x"
                aria-hidden="true"
              />
            </button>
          </div>
          <div
            v-if="$slots.filters"
            class="command__filters"
          >
            <slot name="filters" />
          </div>
          <div
            :id="`${id}-list`"
            ref="list"
            class="command__list"
            role="listbox"
            :aria-label="label"
            :aria-busy="loading || undefined"
          >
            <template
              v-for="(item, index) in shown"
              :key="item.value"
            >
              <div
                v-if="starts[index] === index"
                class="command__group"
                role="presentation"
              >
                {{ item.group }}
              </div>
              <component
                :is="item.href ? 'a' : 'div'"
                :id="`${id}-${index}`"
                class="command__item"
                :class="{ 'is-active': index === active }"
                role="option"
                :href="item.href"
                :tabindex="item.href ? -1 : undefined"
                :aria-selected="index === active"
                :aria-disabled="item.disabled || undefined"
                @mousedown.prevent
                @mousemove="!item.disabled && (active = index)"
                @click="onItemClick($event, item)"
              >
                <slot
                  name="item"
                  :item="item"
                  :query="query"
                  :active="index === active"
                >
                  <IconGlyph
                    v-if="item.icon"
                    class="command__icon"
                    :icon="item.icon"
                  />
                  <span class="command__main">
                    <span
                      class="command__name"
                      :class="{ 'command__name--code': item.code }"
                    ><Marked :text="item.label" /></span>
                    <span
                      v-if="item.note"
                      class="command__note"
                    ><Marked :text="item.note" /></span>
                  </span>
                  <span
                    v-if="item.hint"
                    class="command__hint"
                  >{{ item.hint }}</span>
                </slot>
              </component>
            </template>
            <p
              v-if="emptyLabel && shown.length === 0 && !loading && query.trim()"
              class="command__empty"
              role="status"
            >
              {{ emptyLabel }}
            </p>
          </div>
          <div
            v-if="$slots.footer"
            class="command__footer"
          >
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
