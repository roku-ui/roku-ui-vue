<script setup lang="ts" generic="T extends TableRow">
// Rows compared down their columns, with a keyboard: one row is current, rows
// can be selected, ordered by a column, and opened to show the rows in them. For
// figures that are only read, write a .table by hand; for a hierarchy with
// nothing to compare, use <RTree>. Renders .table in a .table-box
// (components.css).
//
// It draws the rows in the order given. A press on a column's name changes
// `v-model:sort`; ordering `rows` by it is the app's (siblings among siblings,
// so a branch keeps its rows).
//
// The table is one Tab stop, the current row. Up / Down, Home / End, Page Up /
// Page Down move; Enter
// or a double click activates. Right opens a
// row that holds rows, then goes into the cells, where Right / Left step and Up
// / Down keep the column; Left from the first cell comes back to the row, then
// closes it or goes out to its parent; `*` opens every row beside the current
// one. It is an ARIA grid, and a treegrid when a row holds rows.
//
// With `selectable`, rows are selected as files are on a desktop: a press takes
// one row, with Ctrl (Cmd) it adds or leaves out one, with Shift it takes all
// from the last one; a drag draws a box over them. Space is Ctrl and a press;
// Shift with Up / Down, Home / End, Page Up / Page Down selects on the way; Ctrl+A takes every row
// drawn, Esc none. Going to another row without Shift keeps the selection. On a
// touch screen each row has a box to tick instead.
//
// With `virtual`, only the rows in view are drawn, for a table of thousands of
// rows: every row has to be as tall as the others.
import type { IconSource } from '../utils/icon'
import type { TreeRow } from '../utils/tree-rows'
import { computed, nextTick, ref } from 'vue'
import { IconGlyph } from '../utils/icon'
import { useTreeRows } from '../utils/tree-rows'

export interface TableRow {
  /** Unique in the whole table. */
  key: string
  /** The name of the row: what the first column shows. */
  label: string
  /** An icon, a class or a component, before the label. */
  icon?: IconSource
  /** An icon, a class or a component, while the row is open. */
  openIcon?: IconSource
  /** Shown dimmed after the label: a count, a state. */
  note?: string
  /** The rows in it, one level in. Given, even empty, the row can be opened. */
  children?: readonly TableRow[]
  /** Drawn dimmed, its label struck through: something that ended, kept for the record. */
  muted?: boolean
  /** It cannot be selected, and the row it is in leaves it out; it can still be activated. */
  unselectable?: boolean
  /** It cannot be activated or selected; it can still be moved to and opened. */
  disabled?: boolean
}

export interface TableColumn {
  /** The field of the row it shows, unless the slot `cell-<key>` draws it. The first column shows `label`. */
  key: string
  title: string
  /** A CSS width, `6rem`, or `fit`: as wide as what is in it. The first column takes what is left. */
  width?: string
  /** Figures: at the right, in digits of one width. Ordered largest first at the first press. */
  numeric?: boolean
  /** Where a column that is not `numeric` stands its text. */
  align?: 'start' | 'center' | 'end'
  /** Its name is a button that changes `v-model:sort`. */
  sortable?: boolean
  /** Left out where the table is narrower than this: 30, 40 or 56rem. It goes by the table, not the window. */
  hideBelow?: 'sm' | 'md' | 'lg'
}

export interface TableSort {
  /** The `key` of the column. */
  by: string
  dir: 'ascending' | 'descending'
}

const props = defineProps<{
  /** The columns, in order. The first one names the row. */
  columns: readonly TableColumn[]
  /** The rows, in the order to draw them. They may hold fields of their own, for the columns. */
  rows: readonly T[]
  /** What the table holds, for a screen reader: "Runs", "Memories". */
  label: string
  /** Rows can be selected, with the pointer, the keyboard or a box dragged over them: `v-model:selected`. */
  selectable?: boolean
  /** The names of the columns stay in view while the rows scroll under them. */
  sticky?: boolean
  /** Every row open, whatever `expanded` says: while a search shows only what matches. */
  expandAll?: boolean
  /** The key of the row whose rows the `insert` slot leads; `''` for the top of the table. The row is shown open. */
  insertAt?: string
  /** The rows are being fetched: a spinner while there are none, and those there are step back. */
  loading?: boolean
  /** Said in place of the rows when there are none: "No runs yet". */
  emptyLabel?: string
  /** Draw only the rows in view, for thousands of them. Every row must be as tall as the others; what scrolls is the nearest box around the table that does, or the page. */
  virtual?: boolean
}>()

const emit = defineEmits<{
  /** Enter was pressed on a row, or it was double-clicked. */
  activate: [row: T]
  /** The context menu was asked for on a row: a right click, the Menu key or Shift+F10. Open a `useMenu()` menu at the event. */
  menu: [event: MouseEvent | KeyboardEvent, row: T]
}>()

defineSlots<{
  /** The cell of the column with that key, in place of the field; for the first column, its label. */
  [cell: `cell-${string}`]: (props: { row: T, depth: number, open: boolean }) => unknown
  /** Buttons for a row, at the end of its first column, shown when it is hovered or current. Use small icon buttons (`RButton size="sm"`). */
  actions?: (props: { row: T, depth: number }) => unknown
  /** What stands in place of the rows when there are none, for more than the words of `emptyLabel`: an `.empty-state`. */
  empty?: () => unknown
  /** A row of the app's own at the head of the row `insertAt` names: a field for a new one. */
  insert?: (props: { depth: number }) => unknown
}>()

/** The column the rows are ordered by, or null for the order given. */
const sort = defineModel<TableSort | null>('sort', { default: null })
/** The keys of the open rows. */
const expanded = defineModel<string[]>('expanded', { default: () => [] })
/** The key of the current row: where the keyboard is, and the row that stays filled. */
const current = defineModel<string | undefined>('current')
/** The keys of the selected rows, with `selectable`. Never of a row that holds rows: of those in it. */
const selected = defineModel<string[]>('selected', { default: () => [] })

const root = ref<HTMLElement>()
const spacer = ref<HTMLElement>()

const { rows: drawn, lines, before, after, insertBefore, tabStop, visibleKeys, rowId, rowElement, toggle, focusRow, tickState, tick, onPointerdown, press, onSelectKey, onRowKey, dragging, dragStyle, reveal, focus } = useTreeRows<T>({
  nodes: () => props.rows,
  root,
  row: '.table__row',
  selectable: () => props.selectable,
  expanded,
  current,
  selected,
  expandAll: () => props.expandAll,
  insertAt: () => props.insertAt,
  virtual: () => props.virtual,
  spacer,
})

/** Some row holds rows: each makes room for the arrow, and says its level. */
const nested = computed(() => props.rows.some(row => row.children))

/** What a column sets on its name and on each of its cells. */
const columnLooks = computed(() => props.columns.map((column, at) => {
  const { width } = column
  const fixed = width && width !== 'fit'
  return {
    class: [
      at === 0 ? 'table__name' : 'table__cell',
      { table__num: column.numeric, [`table__cell--${column.hideBelow}`]: column.hideBelow },
    ],
    style: {
      width: width === 'fit' ? '1px' : width,
      minWidth: fixed ? width : undefined,
      maxWidth: fixed ? width : undefined,
      textAlign: column.align,
    },
  }
}))

function sortBy(column: TableColumn): void {
  const first = column.numeric ? 'descending' : 'ascending'
  if (sort.value?.by !== column.key) {
    sort.value = { by: column.key, dir: first }
  }
  else if (sort.value.dir === first) {
    sort.value = { by: column.key, dir: first === 'ascending' ? 'descending' : 'ascending' }
  }
  else {
    sort.value = null
  }
}

function ariaSort(column: TableColumn): 'ascending' | 'descending' | 'none' | undefined {
  if (!column.sortable) {
    return undefined
  }
  return sort.value?.by === column.key ? sort.value.dir : 'none'
}

function activate(row: TreeRow<T>): void {
  if (!row.node.disabled) {
    emit('activate', row.node)
  }
}

const controls = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'

/** The event came from a control in a cell, which has a press of its own. */
function fromControl(event: Event): boolean {
  return (event.target as Element).closest(controls) !== event.currentTarget
    && (event.target as Element).closest(controls) !== null
}

function onClick(event: MouseEvent, row: TreeRow<T>): void {
  if (fromControl(event)) {
    current.value = row.node.key
  }
  // The arrow opens the row and leaves the selection alone.
  else if (row.node.children && (event.target as Element).closest('.tree__toggle')) {
    focusRow(row.node.key, false)
  }
  else {
    press(event, row)
  }
}

function onDoubleClick(event: MouseEvent, row: TreeRow<T>): void {
  if (!fromControl(event)) {
    activate(row)
  }
}

/** Where Right and Left stop in a cell: the controls in it, or the cell when it has none. */
function stopsIn(cell: HTMLElement): HTMLElement[] {
  if (getComputedStyle(cell).display === 'none') {
    return []
  }
  const inside = [...cell.querySelectorAll<HTMLElement>(controls)].filter(element => element.tabIndex !== -1)
  return inside.length > 0 ? inside : [cell]
}

function cellsOf(row: Element): HTMLElement[] {
  return [...row.querySelectorAll<HTMLElement>(':scope > td')]
}

function focusStop(stop: HTMLElement | undefined): void {
  if (!stop) {
    return
  }
  // Only while it is used from the keyboard: a press on a cell goes to its row.
  if (stop.tagName === 'TD') {
    stop.tabIndex = -1
  }
  stop.focus({ preventScroll: true })
  stop.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

function keepColumn(from: HTMLElement, to: TreeRow<T> | undefined): void {
  if (!to) {
    return
  }
  const column = cellsOf(from.closest('tr')!).findIndex(cell => cell.contains(from))
  current.value = to.node.key
  // Its buttons can be focused once it is drawn as the current row.
  void nextTick(() => {
    const row = rowElement(to.node.key)
    focusStop(row ? stopsIn(cellsOf(row)[column]!)[0] : undefined)
  })
}

/** A key pressed in a cell. False when it is not one of the table's. */
function onCellKey(event: KeyboardEvent, at: number): boolean {
  const target = event.target as HTMLElement
  const stops = cellsOf(event.currentTarget as Element).flatMap(cell => stopsIn(cell))
  const place = stops.indexOf(target)
  if (place === -1) {
    return false
  }
  switch (event.key) {
    case 'ArrowRight': {
      focusStop(stops[place + 1])
      break
    }
    case 'ArrowLeft': {
      if (place === 0) {
        focusRow(drawn.value[at]!.node.key)
      }
      else {
        focusStop(stops[place - 1])
      }
      break
    }
    case 'ArrowDown': {
      keepColumn(target, drawn.value[at + 1])
      break
    }
    case 'ArrowUp': {
      keepColumn(target, drawn.value[at - 1])
      break
    }
    case 'Home': {
      focusStop(stops[0])
      break
    }
    case 'End': {
      focusStop(stops.at(-1))
      break
    }
    default: {
      return false
    }
  }
  event.preventDefault()
  return true
}

function onKeydown(event: KeyboardEvent, at: number): void {
  const target = event.target as HTMLElement
  const inCell = target !== event.currentTarget
  // A field in a cell keeps every key; so does what a control does with Enter and Space.
  if (target.matches('input, textarea, select, [contenteditable]') || onSelectKey(event, at)) {
    return
  }
  if (event.altKey || event.ctrlKey || event.metaKey || (inCell && (onCellKey(event, at) || target.tagName !== 'TD'))) {
    return
  }
  onRowKey(event, at, {
    activate,
    enter: activate,
    menu: (from, node) => emit('menu', from, node),
    into: () => {
      const first = cellsOf(event.currentTarget as Element).flatMap(cell => stopsIn(cell))[0]
      focusStop(first)
    },
  })
}

function field(row: T, column: TableColumn): unknown {
  return (row as unknown as Record<string, unknown>)[column.key]
}

defineExpose({ reveal, focus, visibleKeys })
</script>

<template>
  <div class="table-box">
    <table
      ref="root"
      class="table"
      :class="{ 'table--sticky': sticky }"
      :role="nested ? 'treegrid' : 'grid'"
      :aria-label="label"
      :aria-busy="loading || undefined"
      :aria-multiselectable="selectable || undefined"
      :aria-rowcount="virtual ? drawn.length + 1 : undefined"
      @pointerdown="onPointerdown"
    >
      <thead>
        <tr :aria-rowindex="virtual ? 1 : undefined">
          <th
            v-for="(column, at) in columns"
            :key="column.key"
            scope="col"
            :class="columnLooks[at]!.class"
            :style="columnLooks[at]!.style"
            :aria-sort="ariaSort(column)"
          >
            <button
              v-if="column.sortable"
              type="button"
              class="table__sort"
              @click="sortBy(column)"
            >
              {{ column.title }}
            </button>
            <template v-else>
              {{ column.title }}
            </template>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-if="rows.length === 0 && insertAt === undefined && (loading || emptyLabel || $slots.empty)"
          class="table__blank"
        >
          <td :colspan="columns.length">
            <span
              v-if="loading"
              class="spinner"
              aria-hidden="true"
            />
            <slot
              v-else
              name="empty"
            >
              {{ emptyLabel }}
            </slot>
          </td>
        </tr>
        <tr
          v-if="virtual"
          ref="spacer"
          class="table__spacer"
          aria-hidden="true"
        >
          <td
            :colspan="columns.length"
            :style="{ height: `${before}px` }"
          />
        </tr>
        <template
          v-for="{ key, row, at, gap } in lines"
          :key="key"
        >
          <!-- The rows between the current one, drawn where it is, and those in view. -->
          <tr
            v-if="gap !== undefined"
            class="table__spacer"
            aria-hidden="true"
          >
            <td
              :colspan="columns.length"
              :style="{ height: `${gap}px` }"
            />
          </tr>
          <tr
            v-else-if="!row"
            class="table__insert"
          >
            <td :colspan="columns.length">
              <div
                class="table__lead"
                :style="{ '--tree-depth': insertBefore!.depth }"
              >
                <span
                  class="tree__indent"
                  aria-hidden="true"
                />
                <span
                  v-if="nested"
                  class="tree__toggle"
                  aria-hidden="true"
                />
                <slot
                  name="insert"
                  :depth="insertBefore!.depth"
                />
              </div>
            </td>
          </tr>
          <tr
            v-else
            :id="rowId(row.node.key)"
            class="table__row"
            :class="{ 'is-current': current === row.node.key, 'table__row--muted': row.node.muted }"
            :aria-level="nested ? row.depth + 1 : undefined"
            :aria-posinset="nested ? row.position : undefined"
            :aria-setsize="nested ? row.size : undefined"
            :aria-expanded="row.node.children ? row.open : undefined"
            :aria-selected="selectable ? tickState(row.node).checked : undefined"
            :aria-disabled="row.node.disabled || undefined"
            :aria-rowindex="virtual ? at + 2 : undefined"
            :tabindex="tabStop === row.node.key ? 0 : -1"
            @click="onClick($event, row)"
            @dblclick="onDoubleClick($event, row)"
            @keydown="onKeydown($event, at)"
            @focusin="current = row.node.key"
            @contextmenu.prevent="current = row.node.key; emit('menu', $event, row.node)"
          >
            <td
              v-for="(column, place) in columns"
              :key="column.key"
              :class="columnLooks[place]!.class"
              :style="columnLooks[place]!.style"
            >
              <div
                v-if="place === 0"
                class="table__lead"
                :style="{ '--tree-depth': row.depth }"
              >
                <span
                  class="tree__indent"
                  aria-hidden="true"
                />
                <span
                  v-if="nested"
                  class="tree__toggle"
                  aria-hidden="true"
                  @click="row.node.children && toggle(row)"
                  @dblclick.stop
                >
                  <span
                    v-if="row.node.children"
                    class="ri ri-chevron-right"
                  />
                </span>
                <input
                  v-if="selectable"
                  class="checkbox tree__check"
                  type="checkbox"
                  tabindex="-1"
                  :aria-label="row.node.label"
                  :disabled="row.node.disabled || tickState(row.node).empty"
                  :checked="tickState(row.node).checked"
                  :indeterminate="tickState(row.node).mixed"
                  @change="tick(row.node)"
                >
                <IconGlyph
                  v-if="row.node.icon"
                  class="tree__icon"
                  :icon="row.open && row.node.openIcon ? row.node.openIcon : row.node.icon"
                />
                <span class="tree__label">
                  <slot
                    :name="`cell-${column.key}`"
                    :row="row.node"
                    :depth="row.depth"
                    :open="row.open"
                  >{{ row.node.label }}</slot>
                </span>
                <span
                  v-if="row.node.note"
                  class="tree__note"
                >{{ row.node.note }}</span>
                <span
                  v-if="selectable && row.node.children && !row.open && tickState(row.node).ticked > 0"
                  class="badge"
                  aria-hidden="true"
                >{{ tickState(row.node).ticked }}</span>
                <span
                  v-if="$slots.actions"
                  class="table__actions"
                >
                  <slot
                    name="actions"
                    :row="row.node"
                    :depth="row.depth"
                  />
                </span>
              </div>
              <slot
                v-else
                :name="`cell-${column.key}`"
                :row="row.node"
                :depth="row.depth"
                :open="row.open"
              >
                {{ field(row.node, column) }}
              </slot>
            </td>
          </tr>
        </template>
        <tr
          v-if="virtual"
          class="table__spacer"
          aria-hidden="true"
        >
          <td
            :colspan="columns.length"
            :style="{ height: `${after}px` }"
          />
        </tr>
      </tbody>
    </table>
    <Teleport to="body">
      <div
        v-if="dragging"
        class="drag-select"
        :style="dragStyle"
      />
    </Teleport>
  </div>
</template>
