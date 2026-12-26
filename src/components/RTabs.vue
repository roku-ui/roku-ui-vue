<script setup lang="ts" generic="T extends string">
// Parts of a view, one shown at a time: the sections of a settings dialog, the
// editors of a record. A row of tabs over the part they show, or with
// `vertical` a rail down its side (it turns into a row on a narrow screen).
// Renders .tabs (components.css).
//
// The part is a slot named after the tab's value; or one default slot that is
// told the value. Where the options only change how the same content is drawn
// or counted (list or grid, a time range), use <RSegmented>.
//
// Keyboard follows the WAI-ARIA tabs: the list is one Tab stop (the chosen
// tab), the arrow keys move and choose, Home / End go to the ends.
import type { IconSource } from '../utils/icon'
import { computed, ref, useId } from 'vue'
import { IconGlyph } from '../utils/icon'
import { nextEnabled } from '../utils/options'

export interface TabOption<V extends string = string> {
  value: V
  label: string
  /** An icon: a class, e.g. `i-jannchie-settings`, or a component. */
  icon?: IconSource
  /** Shown dimmed after the label: a count, a state. */
  note?: string
  /** It cannot be chosen now. */
  disabled?: boolean
}

const props = defineProps<{
  /** The tabs, in order. */
  options: readonly TabOption<T>[]
  /** What the tabs divide, for a screen reader: "Settings", "Character". */
  label: string
  /** A rail down the side of the part instead of a row over it: for more than a few tabs, or a settings page. */
  vertical?: boolean
}>()

const slots = defineSlots<{
  /** The part of a tab: a slot named after its `value`. */
  [value: string]: ((props: { value: T }) => unknown) | undefined
  /** The part, when one slot shows them all: it is told the chosen value. */
  default?: (props: { value: T }) => unknown
}>()

/** The value of the chosen tab. */
const model = defineModel<T>({ required: true })

const id = useId()
const buttons = ref<HTMLButtonElement[]>([])

const hasPanel = computed(() => Boolean(slots[model.value] ?? slots.default))

function tabId(value: string): string {
  return `${id}-tab-${value}`
}

function pick(index: number): void {
  const tab = props.options[index]
  if (!tab || tab.disabled) {
    return
  }
  model.value = tab.value
  buttons.value[index]?.focus()
}

/** The next tab that can be chosen from `from`, going by `step`. */
function next(from: number, step: 1 | -1): number {
  const index = nextEnabled(props.options, from, step)
  return index === -1 ? from : index
}

function onKeydown(event: KeyboardEvent, index: number): void {
  let target: number
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowUp': {
      target = next(index, -1)
      break
    }
    case 'ArrowRight':
    case 'ArrowDown': {
      target = next(index, 1)
      break
    }
    case 'Home': {
      target = next(-1, 1)
      break
    }
    case 'End': {
      target = next(props.options.length, -1)
      break
    }
    default: {
      return
    }
  }
  event.preventDefault()
  pick(target)
}
</script>

<template>
  <div
    class="tabs"
    :class="{ 'tabs--vertical': vertical }"
  >
    <div
      class="tabs__list"
      role="tablist"
      :aria-label="label"
      :aria-orientation="vertical ? 'vertical' : undefined"
    >
      <button
        v-for="(tab, index) in options"
        :id="tabId(tab.value)"
        :key="tab.value"
        ref="buttons"
        type="button"
        role="tab"
        class="tabs__tab"
        :aria-selected="model === tab.value"
        :aria-controls="hasPanel && model === tab.value ? `${id}-panel` : undefined"
        :tabindex="model === tab.value ? 0 : -1"
        :disabled="tab.disabled"
        @click="pick(index)"
        @keydown="onKeydown($event, index)"
      >
        <IconGlyph
          v-if="tab.icon"
          :icon="tab.icon"
        />
        <span class="tabs__label">{{ tab.label }}</span>
        <span
          v-if="tab.note"
          class="tabs__note"
        >{{ tab.note }}</span>
      </button>
    </div>
    <div
      v-if="hasPanel"
      :id="`${id}-panel`"
      class="tabs__panel"
      role="tabpanel"
      :aria-labelledby="tabId(model)"
      tabindex="0"
    >
      <slot
        :name="slots[model] ? model : 'default'"
        :value="model"
      />
    </div>
  </div>
</template>
