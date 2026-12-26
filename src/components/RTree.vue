<script setup lang="ts">
// Things nested in things, opened a level at a time: folders and files, paths
// and the notes at them, the sections of a document. Each node is one row; a
// node with `children` is a branch, which opens to show them one level in,
// under a guide line. Renders .tree (components.css).
//
// The keyboard follows the WAI-ARIA tree: the tree is one Tab stop (the
// current row), Up / Down move, Right opens a branch or goes into it, Left
// closes it or goes out to its parent, Home / End go to the ends, Page Up /
// Page Down a view's height up or down, `*` opens
// every branch beside the current one. Enter opens a branch or activates a
// leaf. There is no type-ahead, so the app can give letters a meaning of its
// own: listen for keydown on the tree and read `v-model:current`.
//
// With `selectable`, leaves are selected as files are on a desktop: a press
// takes one, with Ctrl (Cmd) it adds or leaves out one, with Shift it takes all
// from the last one; a drag draws a box over them. Space is Ctrl and a press
// (on a branch: every leaf in it); Shift with Up / Down, Home / End, Page Up /
// Page Down selects on
// the way; Ctrl+A takes every leaf drawn, Esc none. Going to another row
// without Shift keeps the selection. On a touch screen each row has a box to
// tick instead.
//
// The rows are drawn flat, each with its level, so a long tree stays cheap to
// redraw. Slots add to a row: `meta` the columns at its end, `actions` buttons
// shown when it is hovered or current, `label` a label of its own. `insertAt`
// puts the `insert` slot at the head of a branch: the field a new child is
// typed into.
//
// With `virtual`, only the rows in view are drawn, for a tree of thousands of
// rows: every row has to be as tall as the others.
import type { IconSource } from '../utils/icon'
import type { TreeRow } from '../utils/tree-rows'
import { ref } from 'vue'
import { IconGlyph } from '../utils/icon'
import { useTreeRows } from '../utils/tree-rows'

export interface TreeNode {
  /** Unique in the whole tree. */
  key: string
  label: string
  /** An icon: a class, e.g. `i-jannchie-folder`, or a component. */
  icon?: IconSource
  /** An icon, a class or a component, while the branch is open, e.g. `i-jannchie-folder-open`. */
  openIcon?: IconSource
  /** Shown dimmed after the label: a count, a state. */
  note?: string
  /** The nodes one level in. Given, even empty, the node is a branch. */
  children?: readonly TreeNode[]
  /** Drawn dimmed, its label struck through: something that ended, kept for the record. */
  muted?: boolean
  /** It cannot be selected, and the branch it is in leaves it out; it can still be activated. */
  unselectable?: boolean
  /** It cannot be activated or selected; it can still be moved to and opened. */
  disabled?: boolean
}

const props = defineProps<{
  /** The nodes at the top, in order. */
  nodes: readonly TreeNode[]
  /** What the tree holds, for a screen reader: "Files", "Memories". */
  label: string
  /** Leaves can be selected, with the pointer, the keyboard or a box dragged over them: `v-model:selected`. */
  selectable?: boolean
  /** Every branch open, whatever `expanded` says: while a search shows only what matches. */
  expandAll?: boolean
  /** The key of the branch whose children the `insert` slot leads; `''` for the top of the tree. The branch is shown open. */
  insertAt?: string
  /** Draw only the rows in view, for thousands of them. Every row must be as tall as the others; what scrolls is the nearest box around the tree that does, or the page. */
  virtual?: boolean
}>()

const emit = defineEmits<{
  /** A leaf was clicked, or Enter was pressed on it; a branch was double-clicked. */
  activate: [node: TreeNode]
  /** The context menu was asked for on a row: a right click, the Menu key or Shift+F10. Open a `useMenu()` menu at the event. */
  menu: [event: MouseEvent | KeyboardEvent, node: TreeNode]
}>()

defineSlots<{
  /** The label of a row, in place of `node.label`. */
  label?: (props: { node: TreeNode, depth: number, open: boolean }) => unknown
  /** Columns at the end of a row: a date, a count. Give them fixed widths so they line up down the tree. */
  meta?: (props: { node: TreeNode, depth: number }) => unknown
  /** Buttons for a row, shown when it is hovered or current. Use small icon buttons (`RButton size="sm"`). */
  actions?: (props: { node: TreeNode, depth: number }) => unknown
  /** A row of the app's own at the head of the branch `insertAt` names: a field for a new child. */
  insert?: (props: { depth: number }) => unknown
}>()

/** The keys of the open branches. */
const expanded = defineModel<string[]>('expanded', { default: () => [] })
/** The key of the current row: where the keyboard is, and the row that stays filled. */
const current = defineModel<string | undefined>('current')
/** The keys of the selected leaves, with `selectable`. */
const selected = defineModel<string[]>('selected', { default: () => [] })

const root = ref<HTMLElement>()
const spacer = ref<HTMLElement>()

const { lines, before, after, insertBefore, tabStop, visibleKeys, rowId, toggle, focusRow, tickState, tick, onPointerdown, press, onSelectKey, onRowKey, dragging, dragStyle, reveal, focus } = useTreeRows<TreeNode>({
  nodes: () => props.nodes,
  root,
  row: '.tree__row',
  selectable: () => props.selectable,
  expanded,
  current,
  selected,
  expandAll: () => props.expandAll,
  insertAt: () => props.insertAt,
  virtual: () => props.virtual,
  spacer,
})

function activate(row: TreeRow<TreeNode>): void {
  if (!row.node.disabled) {
    emit('activate', row.node)
  }
}

function onClick(event: MouseEvent, row: TreeRow<TreeNode>): void {
  if (press(event, row)) {
    return
  }
  if (row.node.children) {
    toggle(row)
  }
  else {
    activate(row)
  }
}

/** The arrow opens a branch and leaves the selection alone; on a leaf its place is part of the row. */
function onToggle(event: MouseEvent, row: TreeRow<TreeNode>): void {
  if (row.node.children) {
    event.stopPropagation()
    focusRow(row.node.key, false)
    toggle(row)
  }
}

function onKeydown(event: KeyboardEvent, at: number): void {
  if (event.target !== event.currentTarget || onSelectKey(event, at) || event.altKey || event.ctrlKey || event.metaKey) {
    return
  }
  onRowKey(event, at, {
    activate,
    menu: (from, node) => emit('menu', from, node),
  })
}

defineExpose({ reveal, focus, visibleKeys })
</script>

<template>
  <div
    ref="root"
    class="tree"
    role="tree"
    :aria-label="label"
    :aria-multiselectable="selectable || undefined"
    @pointerdown="onPointerdown"
  >
    <div
      v-if="virtual"
      ref="spacer"
      class="tree__spacer"
      role="none"
      :style="{ height: `${before}px` }"
    />
    <template
      v-for="{ key, row, at, gap } in lines"
      :key="key"
    >
      <!-- The rows between the current one, drawn where it is, and those in view. -->
      <div
        v-if="gap !== undefined"
        class="tree__spacer"
        role="none"
        :style="{ height: `${gap}px` }"
      />
      <div
        v-else-if="!row"
        class="tree__insert"
        role="none"
        :style="{ '--tree-depth': insertBefore!.depth }"
      >
        <span
          class="tree__indent"
          aria-hidden="true"
        />
        <slot
          name="insert"
          :depth="insertBefore!.depth"
        />
      </div>
      <div
        v-else
        :id="rowId(row.node.key)"
        class="tree__row"
        :class="{ 'is-current': current === row.node.key, 'tree__row--muted': row.node.muted }"
        role="treeitem"
        :style="{ '--tree-depth': row.depth }"
        :aria-level="row.depth + 1"
        :aria-posinset="row.position"
        :aria-setsize="row.size"
        :aria-expanded="row.node.children ? row.open : undefined"
        :aria-selected="selectable ? tickState(row.node).checked : undefined"
        :aria-disabled="row.node.disabled || undefined"
        :tabindex="tabStop === row.node.key ? 0 : -1"
        @click="onClick($event, row)"
        @dblclick="row.node.children && activate(row)"
        @keydown="onKeydown($event, at)"
        @focus="current = row.node.key"
        @contextmenu.prevent="current = row.node.key; emit('menu', $event, row.node)"
      >
        <span
          class="tree__indent"
          aria-hidden="true"
        />
        <span
          class="tree__toggle"
          aria-hidden="true"
          @click="onToggle($event, row)"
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
          @click.stop
          @dblclick.stop
          @change="tick(row.node)"
        >
        <IconGlyph
          v-if="row.node.icon"
          class="tree__icon"
          :icon="row.open && row.node.openIcon ? row.node.openIcon : row.node.icon"
        />
        <span class="tree__label">
          <slot
            name="label"
            :node="row.node"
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
          class="tree__actions"
          @click.stop
          @dblclick.stop
        >
          <slot
            name="actions"
            :node="row.node"
            :depth="row.depth"
          />
        </span>
        <span
          v-if="$slots.meta"
          class="tree__meta"
        >
          <slot
            name="meta"
            :node="row.node"
            :depth="row.depth"
          />
        </span>
      </div>
    </template>
    <div
      v-if="virtual"
      class="tree__spacer"
      role="none"
      :style="{ height: `${after}px` }"
    />
    <Teleport to="body">
      <div
        v-if="dragging"
        class="drag-select"
        :style="dragStyle"
      />
    </Teleport>
  </div>
</template>
