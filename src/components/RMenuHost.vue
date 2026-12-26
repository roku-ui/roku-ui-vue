<script setup lang="ts">
// Renders the menu opened through useMenu(). Mount it once, near the root of
// the app. Renders .menu--floating inside .menu-layer (components.css).
//
// A submenu opens beside its item, to any depth. On its way there the pointer
// may cross other items: they do not take the submenu away while it keeps
// heading for it.
//
// Keyboard: the arrow keys move, Enter / Space run the item, ArrowRight opens
// a submenu and ArrowLeft leaves it, Home / End go to the ends, Esc closes one
// level. The menu closes when the page is pressed, scrolled or resized, and
// focus returns to where it was.
import type { MenuAction, MenuItem } from '../composables/menu'
import type { Point } from '../utils/safe-triangle'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useLayer, useOutsidePress } from '../composables/layers'
import { useMenu } from '../composables/menu'
import { IconGlyph } from '../utils/icon'
import { isHeadingFor } from '../utils/safe-triangle'

defineProps<{
  /** Shown in a submenu that turned out to have no items, in the user's language. Without it the submenu shows nothing. */
  emptyLabel?: string
}>()

interface Level {
  /** The item this submenu belongs to; null for the menu itself. */
  parent: MenuAction | null
  /** Null while they are loading. */
  items: MenuItem[] | null
}

/** Between a menu and the edge of the window. */
const edge = 8
/** Between an item and its submenu. */
const gap = 2
/** How long the pointer may go without coming closer to the submenu before the item under it counts, in ms. */
const patience = 200

const { close, request } = useMenu()

/**
 * The highlighted item of each level, from the menu inwards. The keys are on
 * the last one; when that item has a submenu, it shows as one more level.
 */
const path = ref<number[]>([])
/** What the loaders returned; null while one is running. */
const loaded = shallowRef(new Map<MenuAction, MenuItem[] | null>())
const positions = ref<Array<{ left: number, top: number }>>([])
const panels: Array<HTMLElement | undefined> = []
const loading = new WeakMap<MenuAction, Promise<void>>()
let restoreTarget: HTMLElement | null = null

/** Where the pointer last was on the highlighted item; null when the keys went there. */
let start: Point | null = null
/** The item the pointer is crossing on its way to a submenu. */
let crossing: { level: number, index: number, point: Point, distance: number } | null = null
let timer: ReturnType<typeof setTimeout> | undefined

const visible = computed(() => request.value !== null)

function isAction(item: MenuItem | undefined): item is MenuAction {
  return item !== undefined && !('divider' in item) && !('heading' in item)
}

function isSelectable(item: MenuItem | undefined): item is MenuAction {
  return isAction(item) && !item.disabled
}

/** What a loader returned: null while it runs, nothing when it failed. */
function itemsOf(item: MenuAction): MenuItem[] | null {
  const items = loaded.value.get(item)
  return items === undefined ? [] : items
}

const levels = computed<Level[]>(() => {
  if (!request.value) {
    return []
  }
  let items: MenuItem[] | null = request.value.items
  const result: Level[] = [{ parent: null, items }]
  for (const index of path.value) {
    const parent: MenuItem | undefined = items?.[index]
    if (!isSelectable(parent) || !parent.submenu) {
      break
    }
    items = Array.isArray(parent.submenu) ? parent.submenu : itemsOf(parent)
    result.push({ parent, items })
  }
  return result
})

/** The level the keys are on. */
const depth = computed(() => Math.max(0, path.value.length - 1))

useLayer(visible)
useOutsidePress(visible, () => panels, close)

function setPanel(level: number, element: unknown): void {
  panels[level] = element instanceof HTMLElement ? element : undefined
}

function clamp(left: number, top: number, panel: HTMLElement): { left: number, top: number } {
  return {
    left: Math.max(edge, Math.min(left, window.innerWidth - panel.offsetWidth - edge)),
    top: Math.max(edge, Math.min(top, window.innerHeight - panel.offsetHeight - edge)),
  }
}

function place(): void {
  if (!request.value) {
    return
  }
  const next: typeof positions.value = []
  let toRight = true
  for (const level of levels.value.keys()) {
    const panel = panels[level]
    if (!panel) {
      break
    }
    if (level === 0) {
      next.push(clamp(request.value.x, request.value.y, panel))
      continue
    }
    const parent = panels[level - 1]!
    const row = parent.querySelector<HTMLElement>(`[data-index="${path.value[level - 1]}"]`)
    if (!row) {
      break
    }
    const left = next[level - 1]!.left + parent.clientLeft + row.offsetLeft
    const top = next[level - 1]!.top + parent.clientTop + row.offsetTop - parent.scrollTop
    const before = left - gap - panel.offsetWidth
    const after = left + row.offsetWidth + gap
    const fitsBefore = before >= edge
    const fitsAfter = after + panel.offsetWidth + edge <= window.innerWidth
    // Beside the item, on the side the level before went to; on the other one when there is no room.
    if (fitsBefore || fitsAfter) {
      toRight = toRight ? fitsAfter : !fitsBefore
      next.push(clamp(toRight ? after : before, top - 4, panel))
    }
    // On a phone neither side has room: under the item, which stays in sight.
    else {
      next.push(clamp(left + edge, top + row.offsetHeight + gap, panel))
    }
  }
  positions.value = next
}

/** Run the loader of a submenu, unless its items are here or on their way. */
function load(item: MenuAction): Promise<void> {
  const { submenu } = item
  if (typeof submenu !== 'function' || loaded.value.get(item)) {
    return Promise.resolve()
  }
  if (!loaded.value.has(item)) {
    loaded.value = new Map(loaded.value).set(item, null)
  }
  // Also when the menu was closed and opened again in the meantime.
  const running = loading.get(item)
  if (running) {
    return running
  }
  async function fetchItems(): Promise<void> {
    try {
      const result = await (submenu as () => Promise<MenuItem[]> | MenuItem[])()
      loaded.value = new Map(loaded.value).set(item, result)
    }
    finally {
      loading.delete(item)
      if (!loaded.value.get(item)) {
        const rest = new Map(loaded.value)
        rest.delete(item)
        loaded.value = rest
      }
    }
  }
  const promise = fetchItems()
  loading.set(item, promise)
  return promise
}

function stopCrossing(): void {
  clearTimeout(timer)
  crossing = null
}

/** Highlight an item; `from` is where the pointer is, when it was the pointer. */
function highlight(level: number, index: number, from: Point | null = null): void {
  stopCrossing()
  start = from
  path.value = [...path.value.slice(0, level), index]
  const item = levels.value[level]?.items?.[index]
  if (isSelectable(item) && item.submenu) {
    void load(item)
  }
}

/** Back to the item whose submenu the keys are in. False on the first level. */
function leave(): boolean {
  if (path.value.length < 2) {
    return false
  }
  stopCrossing()
  start = null
  path.value = path.value.slice(0, -1)
  return true
}

/** How far the pointer still has to go to the open submenu; null when it is not heading there. */
function distanceToSubmenu(level: number, point: Point): number | null {
  const submenu = levels.value.length > path.value.length ? panels[path.value.length] : undefined
  if (!start || !submenu || level >= path.value.length) {
    return null
  }
  const rect = submenu.getBoundingClientRect()
  if (!isHeadingFor(rect, start, point)) {
    return null
  }
  return Math.max(rect.left - point.x, point.x - rect.right)
}

function onPointermove(level: number, event: PointerEvent): void {
  // A finger does not hover; what it presses is up to onClick.
  if (event.pointerType === 'touch') {
    return
  }
  const row = (event.target as Element).closest<HTMLElement>('[data-index]')
  if (!row) {
    stopCrossing()
    return
  }
  const index = Number(row.dataset.index)
  const point = { x: event.clientX, y: event.clientY }
  if (level === path.value.length - 1 && path.value[level] === index) {
    stopCrossing()
    start = point
    return
  }
  const distance = distanceToSubmenu(level, point)
  if (distance === null) {
    highlight(level, index, point)
    return
  }
  const closer = !crossing || distance < crossing.distance
  crossing = { level, index, point, distance: closer ? distance : crossing!.distance }
  if (closer) {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (crossing) {
        highlight(crossing.level, crossing.index, crossing.point)
      }
    }, patience)
  }
}

async function run(item: MenuAction): Promise<void> {
  // Close first, so what the action opens (a dialog) is not under a stale menu.
  close()
  await item.onSelect?.()
}

function onClick(level: number, index: number, item: MenuAction, event: MouseEvent): void {
  if (item.disabled) {
    return
  }
  if (!item.submenu) {
    void run(item)
  }
  // A finger has not moved over the item before pressing it.
  else if (path.value[level] !== index) {
    highlight(level, index)
  }
  // Pressed again, it puts away the submenu that covers the items below.
  else if ((event as PointerEvent).pointerType === 'touch') {
    path.value = path.value.slice(0, level)
  }
}

function step(list: MenuItem[], from: number | null, direction: 1 | -1): number | null {
  let index = from ?? (direction === 1 ? -1 : list.length)
  for (let tries = 0; tries < list.length; tries++) {
    index = (index + direction + list.length) % list.length
    if (isSelectable(list[index])) {
      return index
    }
  }
  return null
}

/** Move the keys on the level they are on, and keep the item in sight. */
function move(from: number | null, direction: 1 | -1): void {
  const level = depth.value
  const next = step(levels.value[level]?.items ?? [], from, direction)
  if (next !== null) {
    highlight(level, next)
    panels[level]?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: 'nearest' })
  }
}

/** Put the keys on the first item of the highlighted item's submenu. */
async function enter(item: MenuAction): Promise<void> {
  const from = path.value
  await load(item)
  // The highlight went elsewhere, or the menu closed, while the items loaded.
  if (path.value !== from || !visible.value) {
    return
  }
  const first = step(levels.value[from.length]?.items ?? [], null, 1)
  if (first !== null) {
    highlight(from.length, first)
  }
}

function navigate(event: KeyboardEvent): boolean {
  const index = path.value.at(-1) ?? null
  const item = index === null ? undefined : levels.value[depth.value]?.items?.[index]
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp': {
      move(index, event.key === 'ArrowDown' ? 1 : -1)
      return true
    }
    case 'Home':
    case 'End': {
      move(null, event.key === 'Home' ? 1 : -1)
      return true
    }
    case 'ArrowRight': {
      if (isSelectable(item) && item.submenu) {
        void enter(item)
      }
      return true
    }
    case 'ArrowLeft': {
      leave()
      return true
    }
    case 'Enter':
    case ' ': {
      if (isSelectable(item)) {
        void (item.submenu ? enter(item) : run(item))
      }
      return true
    }
    case 'Escape': {
      if (!leave()) {
        close()
      }
      return true
    }
    case 'Tab': {
      close()
      return false
    }
    default: {
      return false
    }
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (!event.defaultPrevented && navigate(event)) {
    event.preventDefault()
  }
}

function onScroll(event: Event): void {
  // A long menu scrolls, and its submenu goes along; anything else moving means the menu no longer points at its target.
  if (panels.some(panel => panel?.contains(event.target as Node | null))) {
    place()
    return
  }
  close()
}

function listen(on: boolean): void {
  if (globalThis.window === undefined) {
    return
  }
  const method = on ? 'addEventListener' : 'removeEventListener'
  document[method]('keydown', onKeydown as EventListener)
  window[method]('scroll', onScroll, true)
  window[method]('resize', close)
}

// Opened, closed, or opened elsewhere while it is showing.
watch(request, (value, previous) => {
  stopCrossing()
  start = null
  path.value = []
  loaded.value = new Map()
  if (value && previous) {
    return
  }
  listen(value !== null)
  const active = document.activeElement
  if (value) {
    restoreTarget = active instanceof HTMLElement ? active : null
    return
  }
  const target = restoreTarget
  restoreTarget = null
  const focusLeftBehind = !active || active === document.body || panels.some(panel => panel?.contains(active))
  if (target?.isConnected && focusLeftBehind) {
    target.focus({ preventScroll: true })
  }
})

watch(levels, place, { flush: 'post' })

// The level the keys are on has the focus, so a screen reader reads its items.
watch([visible, depth], () => {
  if (visible.value) {
    panels[depth.value]?.focus({ preventScroll: true })
  }
}, { flush: 'post' })

onBeforeUnmount(() => {
  stopCrossing()
  listen(false)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="menu">
      <div
        v-if="visible"
        class="menu-layer"
        @contextmenu.prevent
      >
        <ul
          v-for="({ parent, items }, level) in levels"
          :key="level"
          :ref="element => setPanel(level, element)"
          class="popover menu menu--floating"
          role="menu"
          tabindex="-1"
          :aria-label="parent?.label"
          :aria-busy="items === null || undefined"
          :aria-activedescendant="path.length === level + 1 ? `r-menu-item-${level}-${path[level]}` : undefined"
          :style="{ left: `${positions[level]?.left ?? 0}px`, top: `${positions[level]?.top ?? 0}px` }"
          @pointermove="onPointermove(level, $event)"
          @pointerleave="stopCrossing"
        >
          <li
            v-if="items === null"
            class="menu__item"
            aria-disabled="true"
          >
            <span
              class="spinner"
              aria-hidden="true"
            />
          </li>
          <li
            v-else-if="parent && items.length === 0 && emptyLabel"
            class="menu__item"
            aria-disabled="true"
          >
            <span class="menu__label">{{ emptyLabel }}</span>
          </li>
          <template
            v-for="(item, index) in items ?? []"
            :key="item.id"
          >
            <li
              v-if="'heading' in item"
              class="menu__group"
              role="presentation"
            >
              {{ item.heading }}
            </li>
            <li
              v-else-if="!isAction(item)"
              class="menu__divider"
              role="separator"
            />
            <li
              v-else
              :id="`r-menu-item-${level}-${index}`"
              class="menu__item"
              :class="{
                'menu__item--danger': item.danger,
                'is-active': path[level] === index && path.length === level + 1,
                'is-parent': path[level] === index && path.length > level + 1,
              }"
              :data-index="index"
              :role="item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'"
              :aria-checked="item.checked"
              :aria-disabled="item.disabled || undefined"
              :aria-haspopup="item.submenu ? 'menu' : undefined"
              :aria-expanded="item.submenu ? path[level] === index : undefined"
              @click="onClick(level, index, item, $event)"
            >
              <IconGlyph
                v-if="item.icon"
                class="menu__icon"
                :icon="item.icon"
              />
              <span class="menu__label">{{ item.label }}</span>
              <span
                v-if="item.shortcut"
                class="menu__shortcut"
              >{{ item.shortcut }}</span>
              <span
                v-if="item.checked"
                class="menu__check ri ri-check"
                aria-hidden="true"
              />
              <span
                v-if="item.submenu"
                class="menu__caret ri ri-chevron-right"
                aria-hidden="true"
              />
            </li>
          </template>
        </ul>
      </div>
    </Transition>
  </Teleport>
</template>
