<script setup lang="ts">
// Things nested in things, opened a level at a time: folders and files, paths
// and the notes at them, the sections of a document. Each node is one row; a
// node with `children` is a branch, which opens to show them one level in,
// under a guide line. Renders .tree (components.css).
//
// The keyboard follows the WAI-ARIA tree: the tree is one Tab stop (the
// current row), Up / Down move, Right opens a branch or goes into it, Left
// closes it or goes out to its parent, Home / End go to the ends, `*` opens
// every branch beside the current one. Enter opens a branch or activates a
// leaf; with `selectable`, Space ticks the row (a branch ticks every leaf in
// it). There is no type-ahead, so the app can give letters a meaning of its
// own: listen for keydown on the tree and read `v-model:current`.
//
// The rows are drawn flat, each with its level, so a long tree stays cheap to
// redraw. Slots add to a row: `meta` the columns at its end, `actions` buttons
// shown when it is hovered or current, `label` a label of its own. `insertAt`
// puts the `insert` slot at the head of a branch: the field a new child is
// typed into.
import { computed, nextTick, ref, useId, watch } from 'vue'

export interface TreeNode {
  /** Unique in the whole tree. */
  key: string
  label: string
  /** Icon class, e.g. `i-jannchie-folder`. */
  icon?: string
  /** Icon class while the branch is open, e.g. `i-jannchie-folder-open`. */
  openIcon?: string
  /** Shown dimmed after the label: a count, a state. */
  note?: string
  /** The nodes one level in. Given, even empty, the node is a branch. */
  children?: readonly TreeNode[]
  /** Drawn dimmed, its label struck through: something that ended, kept for the record. */
  muted?: boolean
  /** It cannot be ticked, and a branch's box leaves it out; it can still be activated. */
  unselectable?: boolean
  /** It cannot be activated or ticked; it can still be moved to and opened. */
  disabled?: boolean
}

interface Row {
  node: TreeNode
  depth: number
  parent?: string
  /** Position among its siblings, from 1, and how many they are. */
  position: number
  size: number
  open: boolean
}

const props = defineProps<{
  /** The nodes at the top, in order. */
  nodes: readonly TreeNode[]
  /** What the tree holds, for a screen reader: "Files", "Memories". */
  label: string
  /** Show a box on every row to tick it; the ticked leaves are `v-model:selected`. */
  selectable?: boolean
  /** Every branch open, whatever `expanded` says: while a search shows only what matches. */
  expandAll?: boolean
  /** The key of the branch whose children the `insert` slot leads; `''` for the top of the tree. The branch is shown open. */
  insertAt?: string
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
/** The keys of the ticked leaves, with `selectable`. */
const selected = defineModel<string[]>('selected', { default: () => [] })

const id = useId()
const root = ref<HTMLElement>()

const openSet = computed(() => new Set(expanded.value))
const selectedSet = computed(() => new Set(selected.value))

/** Every node by key, with the key of its parent: to find a row's parent, and the ancestors to open when one is revealed. */
const index = computed(() => {
  const map = new Map<string, { node: TreeNode, parent?: string }>()
  const walk = (nodes: readonly TreeNode[], parent?: string): void => {
    for (const node of nodes) {
      map.set(node.key, { node, parent })
      if (node.children) {
        walk(node.children, node.key)
      }
    }
  }
  walk(props.nodes)
  return map
})

function isOpen(node: TreeNode): boolean {
  return Boolean(node.children) && (props.expandAll || openSet.value.has(node.key) || props.insertAt === node.key)
}

const rows = computed<Row[]>(() => {
  const out: Row[] = []
  const walk = (nodes: readonly TreeNode[], depth: number, parent?: string): void => {
    for (const [i, node] of nodes.entries()) {
      const open = isOpen(node)
      out.push({ node, depth, parent, position: i + 1, size: nodes.length, open })
      if (open) {
        walk(node.children!, depth + 1, node.key)
      }
    }
  }
  walk(props.nodes, 0)
  return out
})

/** The row the `insert` slot comes before, or -1 at the end; undefined when there is no slot to show. */
const insertBefore = computed(() => {
  if (props.insertAt === undefined) {
    return
  }
  if (props.insertAt === '') {
    return { at: 0, depth: 0 }
  }
  const at = rows.value.findIndex(row => row.node.key === props.insertAt)
  return at === -1 ? undefined : { at: at + 1, depth: rows.value[at]!.depth + 1 }
})

/** Where Tab lands: the current row, or the first when none is current or it is not drawn. */
const tabStop = computed(() => {
  const key = current.value
  return key !== undefined && rows.value.some(row => row.node.key === key) ? key : rows.value[0]?.node.key
})

function rowId(key: string): string {
  return `r${id}-${key}`.replaceAll(/[^\w-]/g, char => `_${char.charCodeAt(0).toString(36)}`)
}

function rowElement(key: string): HTMLElement | null | undefined {
  return root.value?.querySelector<HTMLElement>(`#${rowId(key)}`)
}

function setOpen(key: string, open: boolean): void {
  if (openSet.value.has(key) === open) {
    return
  }
  expanded.value = open ? [...expanded.value, key] : expanded.value.filter(k => k !== key)
}

function toggle(row: Row): void {
  setOpen(row.node.key, !openSet.value.has(row.node.key))
}

function focusRow(key: string | undefined, scroll = true): void {
  if (key === undefined) {
    return
  }
  current.value = key
  void nextTick(() => {
    const element = rowElement(key)
    element?.focus({ preventScroll: true })
    if (scroll) {
      element?.scrollIntoView({ block: 'nearest' })
    }
  })
}

/** The leaves at and below a node that can be ticked. */
function leavesOf(node: TreeNode): string[] {
  if (!node.children) {
    return node.disabled || node.unselectable ? [] : [node.key]
  }
  return node.children.flatMap(leavesOf)
}

function tickState(node: TreeNode): { checked: boolean, mixed: boolean, empty: boolean } {
  const leaves = leavesOf(node)
  const ticked = leaves.filter(key => selectedSet.value.has(key)).length
  return { checked: ticked > 0 && ticked === leaves.length, mixed: ticked > 0 && ticked < leaves.length, empty: leaves.length === 0 }
}

function tick(node: TreeNode): void {
  const leaves = leavesOf(node)
  if (leaves.length === 0) {
    return
  }
  const all = leaves.every(key => selectedSet.value.has(key))
  const next = new Set(selected.value)
  for (const key of leaves) {
    if (all) {
      next.delete(key)
    }
    else {
      next.add(key)
    }
  }
  selected.value = [...next]
}

function activate(row: Row): void {
  if (!row.node.disabled) {
    emit('activate', row.node)
  }
}

function onClick(row: Row): void {
  current.value = row.node.key
  if (row.node.children) {
    toggle(row)
  }
  else {
    activate(row)
  }
}

function onToggle(row: Row): void {
  if (!row.node.children || props.expandAll) {
    onClick(row)
    return
  }
  current.value = row.node.key
  toggle(row)
}

function onKeydown(event: KeyboardEvent, at: number): void {
  if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) {
    return
  }
  const row = rows.value[at]!
  const node = row.node
  switch (event.key) {
    case 'ArrowDown': {
      focusRow(rows.value[at + 1]?.node.key)
      break
    }
    case 'ArrowUp': {
      focusRow(rows.value[at - 1]?.node.key)
      break
    }
    case 'Home': {
      focusRow(rows.value[0]?.node.key)
      break
    }
    case 'End': {
      focusRow(rows.value.at(-1)?.node.key)
      break
    }
    case 'ArrowRight': {
      if (!node.children) {
        return
      }
      if (row.open) {
        focusRow(node.children[0]?.key)
      }
      else {
        setOpen(node.key, true)
      }
      break
    }
    case 'ArrowLeft': {
      if (row.open && !props.expandAll) {
        setOpen(node.key, false)
      }
      else {
        focusRow(row.parent)
      }
      break
    }
    case 'Enter': {
      if (node.children) {
        toggle(row)
      }
      else {
        activate(row)
      }
      break
    }
    case ' ': {
      if (props.selectable) {
        tick(node)
      }
      else if (node.children) {
        toggle(row)
      }
      else {
        activate(row)
      }
      break
    }
    case '*': {
      const siblings = row.parent === undefined ? props.nodes : index.value.get(row.parent)!.node.children!
      const branches = siblings.filter(sibling => sibling.children).map(sibling => sibling.key)
      expanded.value = [...new Set([...expanded.value, ...branches])]
      break
    }
    case 'ContextMenu': {
      emit('menu', event, node)
      break
    }
    case 'F10': {
      if (!event.shiftKey) {
        return
      }
      emit('menu', event, node)
      break
    }
    default: {
      return
    }
  }
  event.preventDefault()
}

// A current row that leaves the tree (deleted, filtered out) hands the stop to the first row.
watch(index, (map) => {
  if (current.value !== undefined && !map.has(current.value)) {
    current.value = undefined
  }
})

/** Make a node current and show it: open its ancestors, scroll it into view, and focus it unless `focus` is false. */
function reveal(key: string, options: { focus?: boolean } = {}): void {
  const ancestors: string[] = []
  for (let parent = index.value.get(key)?.parent; parent !== undefined; parent = index.value.get(parent)?.parent) {
    ancestors.push(parent)
  }
  expanded.value = [...new Set([...expanded.value, ...ancestors])]
  current.value = key
  void nextTick(() => {
    const element = rowElement(key)
    element?.scrollIntoView({ block: 'nearest' })
    if (options.focus !== false) {
      element?.focus({ preventScroll: true })
    }
  })
}

/** Focus the current row, or the first. */
function focus(): void {
  focusRow(tabStop.value, false)
}

/** The keys of the rows as drawn, in order. */
const visibleKeys = computed(() => rows.value.map(row => row.node.key))

defineExpose({ reveal, focus, visibleKeys })
</script>

<template>
  <div
    ref="root"
    class="tree"
    role="tree"
    :aria-label="label"
    :aria-multiselectable="selectable || undefined"
  >
    <template
      v-for="(row, at) in rows"
      :key="row.node.key"
    >
      <div
        v-if="insertBefore?.at === at"
        class="tree__insert"
        role="none"
        :style="{ '--tree-depth': insertBefore.depth }"
      >
        <span
          class="tree__indent"
          aria-hidden="true"
        />
        <slot
          name="insert"
          :depth="insertBefore.depth"
        />
      </div>
      <div
        :id="rowId(row.node.key)"
        class="tree__row"
        :class="{ 'is-current': current === row.node.key, 'tree__row--muted': row.node.muted }"
        role="treeitem"
        :style="{ '--tree-depth': row.depth }"
        :aria-level="row.depth + 1"
        :aria-posinset="row.position"
        :aria-setsize="row.size"
        :aria-expanded="row.node.children ? row.open : undefined"
        :aria-selected="selectable ? selectedSet.has(row.node.key) || tickState(row.node).checked : undefined"
        :aria-disabled="row.node.disabled || undefined"
        :tabindex="tabStop === row.node.key ? 0 : -1"
        @click="onClick(row)"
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
          @click.stop="onToggle(row)"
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
          :checked="row.node.children ? tickState(row.node).checked : selectedSet.has(row.node.key)"
          :indeterminate="row.node.children ? tickState(row.node).mixed : false"
          @click.stop
          @dblclick.stop
          @change="tick(row.node)"
        >
        <span
          v-if="row.node.icon"
          class="tree__icon"
          :class="row.open && row.node.openIcon ? row.node.openIcon : row.node.icon"
          aria-hidden="true"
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
      v-if="insertBefore && insertBefore.at >= rows.length"
      class="tree__insert"
      role="none"
      :style="{ '--tree-depth': insertBefore.depth }"
    >
      <span
        class="tree__indent"
        aria-hidden="true"
      />
      <slot
        name="insert"
        :depth="insertBefore.depth"
      />
    </div>
  </div>
</template>
