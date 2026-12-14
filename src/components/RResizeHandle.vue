<script setup lang="ts">
// A bar on the boundary between two columns, dragged to resize one of them:
// the sidebar of a .shell, a detail pane. It takes no room of its own. The
// width is the model, in pixels; the app applies it (for a shell, as the
// --sidebar-w of the .shell). Renders .resize-handle (components.css).
//
// A double click returns to the width the app started with. From the
// keyboard: the arrow keys move by 16px, Home and End go to the limits, Enter
// returns to the starting width.
import { ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  /** What it resizes, for a screen reader: "Sidebar width". */
  label: string
  /** The narrowest the column gets, in pixels. */
  min: number
  /** The widest the column gets, in pixels. */
  max: number
  /** Which side of the handle the resized column is on: `start` for a sidebar before it, `end` for a pane after it. */
  side?: 'start' | 'end'
  /** localStorage key the width is remembered under. Without it the width lasts until the page is reloaded. */
  storageKey?: string
}>(), {
  side: 'start',
})

/** The width of the column, in pixels. */
const model = defineModel<number>({ required: true })

const keyStep = 16
const initial = model.value
const dragging = ref(false)
let startX = 0
let startWidth = 0

function clamp(width: number): number {
  return Math.round(Math.min(props.max, Math.max(props.min, width)))
}

// The model is the app's: it holds the new width only once the app has taken
// it. What was last asked for is kept here, so that a second key press in the
// same moment starts from the first, and the width is remembered right away.
let latest = model.value
watch(model, (width) => {
  latest = width
})

function resize(width: number): void {
  latest = clamp(width)
  model.value = latest
}

function remember(): void {
  if (!props.storageKey) {
    return
  }
  try {
    localStorage.setItem(props.storageKey, String(latest))
  }
  catch {
    // No storage (private mode): the width lasts for this visit.
  }
}

function restore(): void {
  if (!props.storageKey || typeof localStorage === 'undefined') {
    return
  }
  try {
    const stored = Number.parseFloat(localStorage.getItem(props.storageKey) ?? '')
    if (Number.isFinite(stored)) {
      resize(stored)
    }
  }
  catch {
    // As above.
  }
}

// Before the first render, so the column does not jump after it.
restore()

function onPointerdown(event: PointerEvent): void {
  if (event.button !== 0) {
    return
  }
  // Keeps the drag from selecting the text it passes over.
  event.preventDefault()
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture?.(event.pointerId)
  dragging.value = true
  startX = event.clientX
  startWidth = latest
}

function onPointermove(event: PointerEvent): void {
  if (!dragging.value) {
    return
  }
  const moved = event.clientX - startX
  resize(startWidth + (props.side === 'start' ? moved : -moved))
}

function onPointerup(): void {
  if (!dragging.value) {
    return
  }
  dragging.value = false
  remember()
}

function set(width: number): void {
  resize(width)
  remember()
}

function onKeydown(event: KeyboardEvent): void {
  const outwards = props.side === 'start' ? 'ArrowRight' : 'ArrowLeft'
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowRight': {
      set(latest + (event.key === outwards ? keyStep : -keyStep))
      break
    }
    case 'Home': {
      set(props.min)
      break
    }
    case 'End': {
      set(props.max)
      break
    }
    case 'Enter': {
      set(initial)
      break
    }
    default: {
      return
    }
  }
  event.preventDefault()
}
</script>

<template>
  <div
    class="resize-handle"
    :class="{ 'is-active': dragging }"
    role="separator"
    aria-orientation="vertical"
    tabindex="0"
    :aria-label="label"
    :aria-valuenow="model"
    :aria-valuemin="min"
    :aria-valuemax="max"
    @pointerdown="onPointerdown"
    @pointermove="onPointermove"
    @pointerup="onPointerup"
    @pointercancel="onPointerup"
    @dblclick="set(initial)"
    @keydown="onKeydown"
  />
</template>
