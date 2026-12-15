// What <RTree> and <RTable> share: rows that can hold rows. Which are open and
// so drawn, which one is current, what a tick on a branch means, and the keys
// that go from row to row. How a row looks, and what a press on it does, is
// each component's own.
import type { Ref } from 'vue'
import { computed, nextTick, useId, watch } from 'vue'

export interface TreeItem {
  key: string
  children?: readonly TreeItem[]
  unselectable?: boolean
  disabled?: boolean
}

export interface TreeRow<T> {
  node: T
  depth: number
  parent?: string
  /** Position among its siblings, from 1, and how many they are. */
  position: number
  size: number
  open: boolean
}

export interface TickState {
  checked: boolean
  mixed: boolean
  /** Nothing in it can be ticked. */
  empty: boolean
}

export interface TreeRowsOptions<T> {
  nodes: () => readonly T[]
  root: Ref<HTMLElement | undefined>
  expanded: Ref<string[]>
  current: Ref<string | undefined>
  selected: Ref<string[]>
  expandAll: () => boolean | undefined
  insertAt: () => string | undefined
}

export interface RowKeyActions<T> {
  selectable: boolean | undefined
  activate: (row: TreeRow<T>) => void
  menu: (event: KeyboardEvent, node: T) => void
  /** Enter, where it does something else than open a branch or activate a leaf. */
  enter?: (row: TreeRow<T>) => void
  /** Right on a leaf or an open branch, where that does not go to the first child. */
  into?: (row: TreeRow<T>) => void
}

export function useTreeRows<T extends TreeItem>(options: TreeRowsOptions<T>) {
  const { root, expanded, current, selected } = options
  const id = useId()

  const openSet = computed(() => new Set(expanded.value))
  const selectedSet = computed(() => new Set(selected.value))

  function childrenOf(node: T): readonly T[] | undefined {
    return node.children as readonly T[] | undefined
  }

  /** Every node by key, with the key of its parent: to find a row's parent, and the ancestors to open when one is revealed. */
  const index = computed(() => {
    const map = new Map<string, { node: T, parent?: string }>()
    const walk = (nodes: readonly T[], parent?: string): void => {
      for (const node of nodes) {
        map.set(node.key, { node, parent })
        walk(childrenOf(node) ?? [], node.key)
      }
    }
    walk(options.nodes())
    return map
  })

  const rows = computed(() => {
    const out: Array<TreeRow<T>> = []
    const walk = (nodes: readonly T[], depth: number, parent?: string): void => {
      for (const [i, node] of nodes.entries()) {
        const children = childrenOf(node)
        const open = Boolean(children) && Boolean(options.expandAll() || openSet.value.has(node.key) || options.insertAt() === node.key)
        out.push({ node, depth, parent, position: i + 1, size: nodes.length, open })
        if (open) {
          walk(children!, depth + 1, node.key)
        }
      }
    }
    walk(options.nodes(), 0)
    return out
  })

  /** The row the `insert` slot comes before, and its level; undefined when there is no slot to show. */
  const insertBefore = computed(() => {
    const key = options.insertAt()
    if (key === undefined) {
      return
    }
    if (key === '') {
      return { at: 0, depth: 0 }
    }
    const at = rows.value.findIndex(row => row.node.key === key)
    return at === -1 ? undefined : { at: at + 1, depth: rows.value[at]!.depth + 1 }
  })

  /** Where Tab lands: the current row, or the first when none is current or it is not drawn. */
  const tabStop = computed(() => {
    const key = current.value
    return key !== undefined && rows.value.some(row => row.node.key === key) ? key : rows.value[0]?.node.key
  })

  /** The keys of the rows as drawn, in order. */
  const visibleKeys = computed(() => rows.value.map(row => row.node.key))

  function rowId(key: string): string {
    return `r${id}-${key}`.replaceAll(/[^\w-]/g, char => `_${char.charCodeAt(0).toString(36)}`)
  }

  function rowElement(key: string): HTMLElement | null | undefined {
    return root.value?.querySelector<HTMLElement>(`#${rowId(key)}`)
  }

  function setOpen(key: string, open: boolean): void {
    if (openSet.value.has(key) !== open) {
      expanded.value = open ? [...expanded.value, key] : expanded.value.filter(k => k !== key)
    }
  }

  function toggle(row: TreeRow<T>): void {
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
  function leavesOf(node: T): string[] {
    const children = childrenOf(node)
    if (!children) {
      return node.disabled || node.unselectable ? [] : [node.key]
    }
    return children.flatMap(child => leavesOf(child))
  }

  /** What each box shows, counted once for the whole tree. */
  const ticks = computed(() => {
    const map = new Map<string, TickState>()
    const count = (node: T): { all: number, ticked: number } => {
      const children = childrenOf(node)
      const sum = { all: 0, ticked: 0 }
      if (children) {
        for (const child of children) {
          const { all, ticked } = count(child)
          sum.all += all
          sum.ticked += ticked
        }
      }
      else if (!node.disabled && !node.unselectable) {
        sum.all = 1
        sum.ticked = selectedSet.value.has(node.key) ? 1 : 0
      }
      map.set(node.key, {
        // A leaf shows what it was given, even one that cannot be ticked here.
        checked: children ? sum.ticked > 0 && sum.ticked === sum.all : selectedSet.value.has(node.key),
        mixed: sum.ticked > 0 && sum.ticked < sum.all,
        empty: sum.all === 0,
      })
      return sum
    }
    for (const node of options.nodes()) {
      count(node)
    }
    return map
  })

  function tickState(node: T): TickState {
    return ticks.value.get(node.key)!
  }

  function tick(node: T): void {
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

  /** A key pressed on the row at `at`. One it knows is taken: its default is prevented. */
  function onRowKey(event: KeyboardEvent, at: number, actions: RowKeyActions<T>): void {
    const row = rows.value[at]!
    const { node } = row
    const children = childrenOf(node)
    const press = (): void => children ? toggle(row) : actions.activate(row)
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
        if (children && !row.open) {
          setOpen(node.key, true)
        }
        else if (actions.into) {
          actions.into(row)
        }
        else if (children) {
          focusRow(children[0]?.key)
        }
        else {
          return
        }
        break
      }
      case 'ArrowLeft': {
        if (row.open && !options.expandAll()) {
          setOpen(node.key, false)
        }
        else {
          focusRow(row.parent)
        }
        break
      }
      case 'Enter': {
        if (actions.enter) {
          actions.enter(row)
        }
        else {
          press()
        }
        break
      }
      case ' ': {
        if (actions.selectable) {
          tick(node)
        }
        else {
          press()
        }
        break
      }
      case '*': {
        const siblings = row.parent === undefined ? options.nodes() : childrenOf(index.value.get(row.parent)!.node)!
        const branches = siblings.filter(sibling => sibling.children).map(sibling => sibling.key)
        expanded.value = [...new Set([...expanded.value, ...branches])]
        break
      }
      case 'ContextMenu': {
        actions.menu(event, node)
        break
      }
      case 'F10': {
        if (!event.shiftKey) {
          return
        }
        actions.menu(event, node)
        break
      }
      default: {
        return
      }
    }
    event.preventDefault()
  }

  // A current row that is gone (deleted, filtered out) hands the stop to the first row.
  watch(index, (map) => {
    if (current.value !== undefined && !map.has(current.value)) {
      current.value = undefined
    }
  })

  /** Make a row current and show it: open its ancestors, scroll it into view, and focus it unless `focus` is false. */
  function reveal(key: string, { focus = true }: { focus?: boolean } = {}): void {
    const ancestors: string[] = []
    for (let parent = index.value.get(key)?.parent; parent !== undefined; parent = index.value.get(parent)?.parent) {
      ancestors.push(parent)
    }
    expanded.value = [...new Set([...expanded.value, ...ancestors])]
    current.value = key
    void nextTick(() => {
      const element = rowElement(key)
      element?.scrollIntoView({ block: 'nearest' })
      if (focus) {
        element?.focus({ preventScroll: true })
      }
    })
  }

  /** Focus the current row, or the first. */
  function focus(): void {
    focusRow(tabStop.value, false)
  }

  return { rows, insertBefore, tabStop, visibleKeys, rowId, rowElement, toggle, focusRow, tickState, tick, onRowKey, reveal, focus }
}
