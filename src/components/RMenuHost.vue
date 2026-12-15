<script setup lang="ts">
// Renders the menu opened through useMenu(). Mount it once, near the root of
// the app. Renders .menu--floating inside .menu-layer (components.css).
//
// Keyboard: the arrow keys move, Enter / Space run the item, ArrowRight opens
// a submenu and ArrowLeft leaves it, Home / End go to the ends, Esc closes one
// level. The menu closes when the page is pressed, scrolled or resized, and
// focus returns to where it was.
import type { MenuAction, MenuItem } from '../composables/menu'
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useLayer, useOutsidePress } from '../composables/layers'
import { useMenu } from '../composables/menu'

defineProps<{
  /** Shown in a submenu that turned out to have no items, in the user's language. Without it the submenu shows nothing. */
  emptyLabel?: string
}>()

const edge = 8

const { close, request } = useMenu()

const rootRef = ref<HTMLElement | null>(null)
const submenuRef = ref<HTMLElement | null>(null)
const position = ref({ left: 0, top: 0 })
const submenuPosition = ref({ left: 0, top: 0 })
/** The highlighted item of the first level. */
const activeIndex = ref<number | null>(null)
/** The highlighted item of the submenu; null while the keys are on the first level. */
const subActiveIndex = ref<number | null>(null)
const loaded = shallowRef(new Map<string, MenuItem[]>())
const loadingId = ref<string | null>(null)
let restoreTarget: HTMLElement | null = null

const visible = computed(() => request.value !== null)
const items = computed<MenuItem[]>(() => request.value?.items ?? [])

function isAction(item: MenuItem | undefined): item is MenuAction {
  return item !== undefined && !('divider' in item)
}

function isSelectable(item: MenuItem | undefined): item is MenuAction {
  return isAction(item) && !item.disabled
}

const activeItem = computed(() => {
  const item = activeIndex.value === null ? undefined : items.value[activeIndex.value]
  return isAction(item) ? item : null
})

/** The open submenu's items; null while they are loading or when there is no submenu. */
const submenuItems = computed<MenuItem[] | null>(() => {
  const submenu = activeItem.value?.submenu
  if (!submenu || activeItem.value?.disabled) {
    return null
  }
  return Array.isArray(submenu) ? submenu : (loaded.value.get(activeItem.value!.id) ?? null)
})

const hasSubmenu = computed(() => Boolean(activeItem.value?.submenu) && !activeItem.value?.disabled)

useLayer(visible)
useOutsidePress(visible, () => [rootRef.value, submenuRef.value], close)

function clamp(left: number, top: number, rect: DOMRect): { left: number, top: number } {
  return {
    left: Math.max(edge, Math.min(left, window.innerWidth - rect.width - edge)),
    top: Math.max(edge, Math.min(top, window.innerHeight - rect.height - edge)),
  }
}

async function placeRoot(): Promise<void> {
  await nextTick()
  const root = rootRef.value
  if (!root || !request.value) {
    return
  }
  position.value = clamp(request.value.x, request.value.y, root.getBoundingClientRect())
}

async function placeSubmenu(): Promise<void> {
  await nextTick()
  const root = rootRef.value
  const submenu = submenuRef.value
  if (!root || !submenu || activeIndex.value === null) {
    return
  }
  const parent = root.querySelector<HTMLElement>(`[data-index="${activeIndex.value}"]`)
  if (!parent) {
    return
  }
  const item = parent.getBoundingClientRect()
  const rect = submenu.getBoundingClientRect()
  // Beside the item; on its other side when there is no room.
  const left = item.right + 2 + rect.width + edge > window.innerWidth
    ? item.left - rect.width - 2
    : item.right + 2
  submenuPosition.value = clamp(left, item.top - 4, rect)
}

async function load(item: MenuAction): Promise<void> {
  if (typeof item.submenu !== 'function' || loaded.value.has(item.id)) {
    return
  }
  loadingId.value = item.id
  try {
    const result = await item.submenu()
    loaded.value = new Map(loaded.value).set(item.id, result)
  }
  finally {
    if (loadingId.value === item.id) {
      loadingId.value = null
    }
  }
}

function highlight(index: number): void {
  subActiveIndex.value = null
  activeIndex.value = index
  const item = items.value[index]
  if (isSelectable(item) && item.submenu) {
    void load(item)
    void placeSubmenu()
  }
}

async function run(item: MenuItem): Promise<void> {
  if (!isSelectable(item) || item.submenu) {
    return
  }
  // Close first, so what the action opens (a dialog) is not under a stale menu.
  close()
  await item.onSelect?.()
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

async function enterSubmenu(): Promise<void> {
  const item = activeItem.value
  if (!item?.submenu || item.disabled) {
    return
  }
  await load(item)
  subActiveIndex.value = step(submenuItems.value ?? [], null, 1)
}

function navigate(event: KeyboardEvent): boolean {
  const inSubmenu = subActiveIndex.value !== null
  const subItems = submenuItems.value ?? []
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp': {
      const direction = event.key === 'ArrowDown' ? 1 : -1
      if (inSubmenu) {
        subActiveIndex.value = step(subItems, subActiveIndex.value, direction) ?? subActiveIndex.value
      }
      else {
        const next = step(items.value, activeIndex.value, direction)
        if (next !== null) {
          highlight(next)
        }
      }
      return true
    }
    case 'Home':
    case 'End': {
      const direction = event.key === 'Home' ? 1 : -1
      if (inSubmenu) {
        subActiveIndex.value = step(subItems, null, direction)
      }
      else {
        const next = step(items.value, null, direction)
        if (next !== null) {
          highlight(next)
        }
      }
      return true
    }
    case 'ArrowRight': {
      if (!inSubmenu) {
        void enterSubmenu()
      }
      return true
    }
    case 'ArrowLeft': {
      subActiveIndex.value = null
      return true
    }
    case 'Enter':
    case ' ': {
      if (inSubmenu) {
        const item = subItems[subActiveIndex.value!]
        if (item) {
          void run(item)
        }
      }
      else if (activeItem.value?.submenu) {
        void enterSubmenu()
      }
      else if (activeItem.value) {
        void run(activeItem.value)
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
  if (event.defaultPrevented) {
    return
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    if (subActiveIndex.value === null) {
      close()
    }
    else {
      subActiveIndex.value = null
    }
    return
  }
  if (navigate(event)) {
    event.preventDefault()
  }
}

function onScroll(event: Event): void {
  // The menu's own list may scroll; anything else moving means the menu no longer points at its target.
  const target = event.target as Node | null
  if (rootRef.value?.contains(target) || submenuRef.value?.contains(target)) {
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

watch(visible, async (on) => {
  listen(on)
  if (!on) {
    activeIndex.value = null
    subActiveIndex.value = null
    loaded.value = new Map()
    loadingId.value = null
    const target = restoreTarget
    restoreTarget = null
    const active = document.activeElement
    const focusLeftBehind = !active || active === document.body || Boolean(rootRef.value?.contains(active))
    if (target?.isConnected && focusLeftBehind) {
      target.focus({ preventScroll: true })
    }
    return
  }
  restoreTarget = document.activeElement instanceof HTMLElement ? document.activeElement : null
  await placeRoot()
  rootRef.value?.focus({ preventScroll: true })
})

// A menu reopened elsewhere while it is showing.
watch(request, (value, previous) => {
  if (value && previous) {
    activeIndex.value = null
    subActiveIndex.value = null
    void placeRoot()
  }
})

watch(submenuItems, () => {
  if (hasSubmenu.value) {
    void placeSubmenu()
  }
})

onBeforeUnmount(() => listen(false))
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
          ref="rootRef"
          class="popover menu menu--floating"
          role="menu"
          tabindex="-1"
          :aria-activedescendant="activeIndex !== null && subActiveIndex === null ? `r-menu-item-${activeIndex}` : undefined"
          :style="{ left: `${position.left}px`, top: `${position.top}px` }"
        >
          <template
            v-for="(item, index) in items"
            :key="item.id"
          >
            <li
              v-if="!isAction(item)"
              class="menu__divider"
              role="separator"
            />
            <li
              v-else
              :id="`r-menu-item-${index}`"
              class="menu__item"
              :class="{
                'menu__item--danger': item.danger,
                'is-active': activeIndex === index && subActiveIndex === null,
                'is-parent': activeIndex === index && subActiveIndex !== null,
              }"
              :data-index="index"
              role="menuitem"
              :aria-disabled="item.disabled || undefined"
              :aria-haspopup="item.submenu ? 'menu' : undefined"
              :aria-expanded="item.submenu ? activeIndex === index : undefined"
              @pointermove="activeIndex === index && subActiveIndex === null || highlight(index)"
              @click="run(item)"
            >
              <span
                v-if="item.icon"
                class="menu__icon"
                :class="item.icon"
                aria-hidden="true"
              />
              <span class="menu__label">{{ item.label }}</span>
              <span
                v-if="item.shortcut"
                class="menu__shortcut"
              >{{ item.shortcut }}</span>
              <span
                v-if="item.submenu"
                class="menu__caret ri ri-chevron-right"
                aria-hidden="true"
              />
            </li>
          </template>
        </ul>

        <ul
          v-if="hasSubmenu && activeItem"
          ref="submenuRef"
          class="popover menu menu--floating"
          role="menu"
          :aria-label="activeItem.label"
          :style="{ left: `${submenuPosition.left}px`, top: `${submenuPosition.top}px` }"
        >
          <li
            v-if="loadingId === activeItem.id"
            class="menu__item"
            aria-disabled="true"
          >
            <span
              class="spinner"
              aria-hidden="true"
            />
          </li>
          <template v-else-if="submenuItems && submenuItems.length > 0">
            <template
              v-for="(item, index) in submenuItems"
              :key="item.id"
            >
              <li
                v-if="!isAction(item)"
                class="menu__divider"
                role="separator"
              />
              <li
                v-else
                class="menu__item"
                :class="{
                  'menu__item--danger': item.danger,
                  'is-active': subActiveIndex === index,
                }"
                role="menuitem"
                :aria-disabled="item.disabled || undefined"
                @pointermove="subActiveIndex = index"
                @click.stop="run(item)"
              >
                <span
                  v-if="item.icon"
                  class="menu__icon"
                  :class="item.icon"
                  aria-hidden="true"
                />
                <span class="menu__label">{{ item.label }}</span>
                <span
                  v-if="item.shortcut"
                  class="menu__shortcut"
                >{{ item.shortcut }}</span>
              </li>
            </template>
          </template>
          <li
            v-else-if="emptyLabel"
            class="menu__item"
            aria-disabled="true"
          >
            <span class="menu__label">{{ emptyLabel }}</span>
          </li>
        </ul>
      </div>
    </Transition>
  </Teleport>
</template>
