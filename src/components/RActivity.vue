<script setup lang="ts">
// One line of what an agent is doing or did: thinking, a tool call, a notice.
// With a body it is a button that opens it: the reasoning, the input and
// output of the tool. Renders .activity (components.css).
import type { IconSource } from '../utils/icon'
import { useId } from 'vue'
import { IconGlyph } from '../utils/icon'

withDefaults(defineProps<{
  /** What it is, in the user's language: the name of the tool, "Thinking". */
  label: string
  /** An icon: a class, e.g. `i-jannchie-terminal`, or a component. */
  icon?: IconSource
  /** About it, cut when it does not fit: the command, the path, the first line. */
  detail?: string
  /** The outcome at a glance, at the end of the row: "61 passed", "exit 1". */
  meta?: string
  /** How long it took or has been taking, as it is to be read: "4.2s". */
  time?: string
  /** `running` is still going (the icon becomes a spinner), `failed` went wrong, `muted` is of little weight. */
  tone?: 'neutral' | 'running' | 'failed' | 'muted'
}>(), {
  icon: undefined,
  detail: undefined,
  meta: undefined,
  time: undefined,
  tone: 'neutral',
})

defineSlots<{
  /** What the row opens to show. Without it the row is a plain line and cannot be pressed. */
  default?: () => unknown
}>()

/** Whether the body is shown. */
const open = defineModel<boolean>('open', { default: false })

const bodyId = useId()
</script>

<template>
  <div>
    <component
      :is="$slots.default ? 'button' : 'div'"
      class="activity"
      :class="{
        'activity--running': tone === 'running',
        'activity--failed': tone === 'failed',
        'activity--muted': tone === 'muted',
      }"
      :type="$slots.default ? 'button' : undefined"
      :aria-expanded="$slots.default ? open : undefined"
      :aria-controls="$slots.default && open ? bodyId : undefined"
      @click="$slots.default && (open = !open)"
    >
      <span
        v-if="tone === 'running'"
        class="activity__icon spinner"
        aria-hidden="true"
      />
      <IconGlyph
        v-else-if="icon"
        class="activity__icon"
        :icon="icon"
      />
      <span class="activity__label">{{ label }}</span>
      <span
        v-if="detail"
        class="activity__detail"
      >{{ detail }}</span>
      <span
        v-if="time"
        class="activity__time"
      >{{ time }}</span>
      <span
        v-if="meta"
        class="activity__meta"
      >{{ meta }}</span>
      <span
        v-if="$slots.default"
        class="activity__caret ri ri-chevron-down"
        aria-hidden="true"
      />
    </component>
    <div
      v-if="$slots.default && open"
      :id="bodyId"
      class="activity__body"
    >
      <slot />
    </div>
  </div>
</template>
