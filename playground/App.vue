<script setup lang="ts">
import type { MenuItem, SegmentedOption, SelectOption } from '../src'
import { ref } from 'vue'
import {
  RConfirmHost,
  RDialog,
  RIconButton,
  RMenuHost,
  RPopover,
  RResizeHandle,
  RSegmented,
  RSelect,
  RSwitch,
  RToastHost,
  useConfirm,
  useMenu,
  useScheme,
  useToast,
} from '../src'

const { mode, cycle } = useScheme()
const toast = useToast()
const { confirm } = useConfirm()
const menu = useMenu()

const nav = [
  { id: 'library', label: 'Library', icon: 'i-jannchie-music' },
  { id: 'playlists', label: 'Playlists', icon: 'i-jannchie-list' },
  { id: 'stats', label: 'Stats', icon: 'i-jannchie-chart-bar' },
  { id: 'settings', label: 'Settings', icon: 'i-jannchie-settings' },
]
const page = ref('library')
const sidebar = ref(232)
const flush = ref(false)

type View = 'list' | 'grid' | 'table'
const viewOptions: SegmentedOption<View>[] = [
  { value: 'list', label: 'List', icon: 'i-jannchie-list' },
  { value: 'grid', label: 'Grid', icon: 'i-jannchie-layout-grid' },
  { value: 'table', label: 'Table', icon: 'i-jannchie-table' },
]
const view = ref<View | null>('list')
const range = ref<'7d' | '30d' | '90d' | null>('30d')

const sortOptions: SelectOption[] = [
  { value: 'recent', label: 'Recently added' },
  { value: 'title', label: 'Title' },
  { value: 'artist', label: 'Artist' },
  { value: 'plays', label: 'Play count', note: 'high to low' },
  { value: 'random', label: 'Shuffled', disabled: true },
]
const sort = ref<string | null>('recent')
const language = ref<string | null>('en')

const notifications = ref(true)
const autoplay = ref(false)
const filter = ref('all')
const query = ref('')

const dialogOpen = ref(false)
const name = ref('Evening rotation')

const rows = [
  { id: 1, title: 'Low tide', sub: 'Marrow & Kin', meta: '3:42' },
  { id: 2, title: 'Paper lanterns', sub: 'Odessa Field', meta: '4:05' },
  { id: 3, title: 'A room with the lights on', sub: 'Hale Verity', meta: '2:58' },
  { id: 4, title: 'Northbound', sub: 'The Quiet Hours', meta: '5:16' },
]
const selected = ref(2)

function rowMenu(title: string): MenuItem[] {
  return [
    { id: 'play', label: 'Play next', icon: 'i-jannchie-play', shortcut: 'Enter' },
    {
      id: 'add',
      label: 'Add to playlist',
      icon: 'i-jannchie-plus',
      submenu: () => new Promise(resolve => setTimeout(resolve, 400, [
        { id: 'p1', label: 'Evening rotation', onSelect: () => toast.show(`Added "${title}" to Evening rotation`) },
        { id: 'p2', label: 'Long drives', onSelect: () => toast.show(`Added "${title}" to Long drives`) },
        { id: 'd', divider: true },
        { id: 'new', label: 'New playlist…', icon: 'i-jannchie-plus' },
      ] satisfies MenuItem[])),
    },
    { id: 'edit', label: 'Edit details', icon: 'i-jannchie-edit', onSelect: () => {
      dialogOpen.value = true
    } },
    { id: 'share', label: 'Share', icon: 'i-jannchie-share', disabled: true },
    { id: 'd1', divider: true },
    { id: 'delete', label: 'Delete', icon: 'i-jannchie-trash', danger: true, shortcut: 'Del', onSelect: () => remove(title) },
  ]
}

async function remove(title: string): Promise<void> {
  const yes = await confirm({
    title: `Delete "${title}"?`,
    message: 'The file is removed from the library. This cannot be undone.',
    confirmLabel: 'Delete',
    danger: true,
  })
  if (yes) {
    toast.show({
      message: `Deleted "${title}"`,
      icon: 'i-jannchie-trash',
      action: { label: 'Undo', onSelect: () => toast.show({ message: 'Restored', tone: 'success', icon: 'i-jannchie-check' }) },
    })
  }
}

function save(): void {
  dialogOpen.value = false
  toast.show({ message: 'Saved', tone: 'success', icon: 'i-jannchie-check' })
}
</script>

<template>
  <div
    class="shell"
    :class="{ 'shell--flush': flush }"
    :style="{ '--sidebar-w': `${sidebar}px` }"
  >
    <aside class="shell__side">
      <p class="group-label px-2 pb-1 pt-2">
        Roku UI
      </p>
      <nav class="flex flex-col gap-px">
        <button
          v-for="item in nav"
          :key="item.id"
          type="button"
          class="btn btn--ghost justify-start"
          :class="{ 'is-active': page === item.id }"
          :aria-current="page === item.id ? 'page' : undefined"
          @click="page = item.id"
        >
          <span
            :class="item.icon"
            aria-hidden="true"
          />
          {{ item.label }}
        </button>
      </nav>
      <div class="mt-auto flex items-center justify-between px-2">
        <span class="text-text-3 text-xs">Scheme: {{ mode }}</span>
        <span class="flex items-center gap-1">
          <RIconButton
            icon="i-jannchie-sidebar"
            label="Flush frame"
            size="sm"
            :pressed="flush"
            @click="flush = !flush"
          />
          <RIconButton
            icon="i-jannchie-sun"
            label="Change scheme"
            size="sm"
            @click="cycle"
          />
        </span>
      </div>
    </aside>

    <RResizeHandle
      v-model="sidebar"
      label="Sidebar width"
      :min="180"
      :max="400"
      storage-key="roku:playground:sidebar"
    />
    <main class="shell__panel">
      <div class="page page--narrow">
        <header class="page-header">
          <div class="page-header__title">
            <h1 class="page-title">
              Library
            </h1>
            <span class="page-header__meta">1,284 tracks</span>
          </div>
          <div class="page-header__actions">
            <RIconButton
              icon="i-jannchie-refresh"
              label="Refresh"
            />
            <button
              type="button"
              class="btn"
            >
              <span
                class="i-jannchie-upload"
                aria-hidden="true"
              />
              Import
            </button>
            <button
              type="button"
              class="btn btn--primary"
              @click="dialogOpen = true"
            >
              <span
                class="i-jannchie-plus"
                aria-hidden="true"
              />
              New playlist
            </button>
          </div>
        </header>

        <div class="page-toolbar">
          <label class="search-field">
            <span
              class="i-jannchie-search"
              aria-hidden="true"
            />
            <input
              v-model="query"
              class="search-field__input"
              type="search"
              placeholder="Search"
              aria-label="Search"
            >
          </label>
          <RSegmented
            v-model="view"
            :options="viewOptions"
            label="View"
          />
          <RSelect
            v-model="sort"
            :options="sortOptions"
            label="Sort by"
            icon="i-jannchie-sort-descending"
            align="end"
          />
          <RPopover align="end">
            <template #trigger="{ toggle, attrs }">
              <button
                type="button"
                class="btn"
                v-bind="attrs"
                @click="toggle"
              >
                <span
                  class="i-jannchie-filter"
                  aria-hidden="true"
                />
                Filters
              </button>
            </template>
            <template #default="{ close }">
              <div class="grid w-64 gap-3 p-3">
                <label class="field">
                  <span class="field__label">Artist</span>
                  <input
                    class="input"
                    placeholder="Any"
                  >
                </label>
                <div class="form-row !min-h-0 !p-0">
                  <span class="form-row__label">Only with lyrics</span>
                  <RSwitch
                    v-model="autoplay"
                    label="Only with lyrics"
                  />
                </div>
                <button
                  type="button"
                  class="btn btn--primary btn--wide"
                  @click="close"
                >
                  Apply
                </button>
              </div>
            </template>
          </RPopover>
        </div>

        <div class="page-body">
          <section class="section">
            <div class="section-head">
              <h2 class="section-title">
                Buttons
              </h2>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                class="btn btn--primary"
              >
                Primary
              </button>
              <button
                type="button"
                class="btn"
              >
                Secondary
              </button>
              <button
                type="button"
                class="btn btn--ghost"
              >
                Ghost
              </button>
              <button
                type="button"
                class="btn btn--danger"
              >
                Danger
              </button>
              <button
                type="button"
                class="btn"
                disabled
              >
                Disabled
              </button>
              <button
                type="button"
                class="btn btn--sm"
              >
                Small
              </button>
              <button
                type="button"
                class="btn"
                disabled
              >
                <span
                  class="spinner"
                  aria-hidden="true"
                />
                Saving
              </button>
              <span class="divider h-5 w-px" />
              <RIconButton
                icon="i-jannchie-heart"
                label="Like"
              />
              <RIconButton
                icon="i-jannchie-heart"
                label="Like"
                tone="filled"
              />
              <RIconButton
                icon="i-jannchie-fill-play"
                label="Play"
                tone="primary"
                round
              />
              <RIconButton
                icon="i-jannchie-shuffle"
                label="Shuffle"
                :pressed="autoplay"
                @click="autoplay = !autoplay"
              />
              <RIconButton
                icon="i-jannchie-heart"
                label="Like"
                size="sm"
              />
              <RIconButton
                icon="i-jannchie-heart"
                label="Like"
                size="lg"
              />
            </div>
          </section>

          <section class="section">
            <div class="section-head">
              <h2 class="section-title">
                Chips
              </h2>
              <button
                type="button"
                class="text-link"
              >
                See all
                <span
                  class="ri ri-chevron-right"
                  aria-hidden="true"
                />
              </button>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button
                v-for="item in ['all', 'albums', 'singles', 'live']"
                :key="item"
                type="button"
                class="chip capitalize"
                :aria-pressed="filter === item"
                @click="filter = item"
              >
                {{ item }}
              </button>
              <span class="chip chip--sm">Tag</span>
              <span class="chip chip--sm chip--success">Synced</span>
              <span class="chip chip--sm chip--warning">Pending</span>
              <span class="chip chip--sm chip--danger">Failed</span>
              <span class="kbd">Ctrl</span>
              <span class="kbd">K</span>
            </div>
          </section>

          <section class="section">
            <div class="section-head">
              <h2 class="section-title">
                List
              </h2>
              <span class="text-text-3 text-xs">Right-click a row</span>
            </div>
            <ul class="list">
              <li
                v-for="(row, index) in rows"
                :key="row.id"
                class="list-row"
                :class="{ 'is-selected': selected === row.id }"
                @click="selected = row.id"
                @contextmenu="menu.openFromEvent($event, rowMenu(row.title))"
              >
                <span class="list-row__index">{{ index + 1 }}</span>
                <span class="list-row__media">
                  <span
                    class="i-jannchie-music"
                    aria-hidden="true"
                  />
                </span>
                <div class="list-row__main">
                  <p class="list-row__title">
                    {{ row.title }}
                  </p>
                  <p class="list-row__sub">
                    {{ row.sub }}
                  </p>
                </div>
                <div class="list-row__actions">
                  <RIconButton
                    icon="i-jannchie-dots"
                    label="More"
                    size="sm"
                    @click.stop="menu.openFromAnchor($event.currentTarget as HTMLElement, rowMenu(row.title))"
                  />
                </div>
                <span class="list-row__meta">{{ row.meta }}</span>
              </li>
              <li class="list-row">
                <span class="list-row__index" />
                <span class="list-row__media skeleton" />
                <div class="list-row__main grid gap-1.5">
                  <span class="skeleton h-3 w-40" />
                  <span class="skeleton h-3 w-24" />
                </div>
              </li>
            </ul>
          </section>

          <section class="section">
            <div class="section-head">
              <h2 class="section-title">
                Settings
              </h2>
            </div>
            <div class="panel px-4 py-1">
              <div class="form-row">
                <div class="form-row__text">
                  <p class="form-row__label">
                    Notifications
                  </p>
                  <p class="form-row__hint">
                    When an import finishes.
                  </p>
                </div>
                <RSwitch
                  v-model="notifications"
                  label="Notifications"
                />
              </div>
              <hr class="divider">
              <div class="form-row">
                <p class="form-row__label">
                  Range
                </p>
                <RSegmented
                  v-model="range"
                  :options="[{ value: '7d', label: '7 days' }, { value: '30d', label: '30 days' }, { value: '90d', label: '90 days' }]"
                  label="Range"
                  size="sm"
                />
              </div>
              <hr class="divider">
              <div class="form-row">
                <p class="form-row__label">
                  Language
                </p>
                <RSelect
                  v-model="language"
                  :options="[{ value: 'en', label: 'English' }, { value: 'zh', label: '简体中文' }, { value: 'ja', label: '日本語' }]"
                  label="Language"
                  size="sm"
                  align="end"
                />
              </div>
              <hr class="divider">
              <div class="form-row form-row--stack">
                <label class="field">
                  <span class="field__label">Library folder</span>
                  <input
                    class="input"
                    value="/music/library"
                  >
                  <span class="field__hint">Scanned every hour.</span>
                </label>
                <label class="field">
                  <span class="field__label">API key</span>
                  <input
                    class="input"
                    aria-invalid="true"
                    value="sk-"
                  >
                  <span class="field__hint field__hint--danger">That key is too short.</span>
                </label>
              </div>
            </div>
          </section>

          <section class="section">
            <div class="empty-state">
              <span class="empty-icon"><span
                class="i-jannchie-music"
                aria-hidden="true"
              /></span>
              <p class="empty-title">
                No playlists yet
              </p>
              <p class="empty-text">
                Group tracks you play together.
              </p>
              <button
                type="button"
                class="btn"
                @click="dialogOpen = true"
              >
                New playlist
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>

    <RDialog
      v-model:open="dialogOpen"
      title="New playlist"
      close-label="Close"
    >
      <div class="grid gap-3">
        <label class="field">
          <span class="field__label">Name</span>
          <input
            v-model="name"
            class="input"
          >
        </label>
        <label class="field">
          <span class="field__label">Description</span>
          <textarea
            class="input"
            rows="3"
          />
        </label>
        <div class="field">
          <span class="field__label">Sort</span>
          <RSelect
            v-model="sort"
            :options="sortOptions"
            label="Sort"
            wide
          />
        </div>
      </div>
      <template #footer>
        <button
          type="button"
          class="btn btn--ghost"
          @click="dialogOpen = false"
        >
          Cancel
        </button>
        <button
          type="button"
          class="btn btn--primary"
          @click="save"
        >
          Create
        </button>
      </template>
    </RDialog>

    <RConfirmHost
      confirm-label="Confirm"
      cancel-label="Cancel"
    />
    <RToastHost />
    <RMenuHost empty-label="Nothing here" />
  </div>
</template>
