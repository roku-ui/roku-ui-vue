// What <RTree> and <RTable> share: rows that can hold rows. Which are open and
// so drawn, which one is current, which are selected (by a press, a key or a box
// dragged over them), and the keys that go from row to row. How a row looks, and
// what else a press on it does, is each component's own.
//
// Only leaves are selected. Pointing at one branch (Space, Ctrl and a press)
// takes every leaf in it. Sweeping over many rows (Shift, a drag, Ctrl+A) takes
// only the leaves that are drawn: a closed branch among them may hold what the
// person has not seen, and what is selected may be about to be deleted.
import type { Ref } from "vue";
import { computed, nextTick, useId, watch } from "vue";
import { useDragSelect } from "../composables/drag-select";
import { scrollerOf, viewOf } from "./drag";
import { useVirtualRows } from "./virtual-rows";

export interface TreeItem {
  key: string;
  children?: readonly TreeItem[];
  unselectable?: boolean;
  disabled?: boolean;
}

export interface TreeRow<T> {
  node: T;
  depth: number;
  parent?: string;
  /** Position among its siblings, from 1, and how many they are. */
  position: number;
  size: number;
  open: boolean;
}

export interface TickState {
  checked: boolean;
  mixed: boolean;
  /** How many leaves in it are ticked. */
  ticked: number;
  /** Nothing in it can be ticked. */
  empty: boolean;
}

export interface TreeRowsOptions<T> {
  nodes: () => readonly T[];
  root: Ref<HTMLElement | undefined>;
  /** Selector of a row in the root. */
  row: string;
  selectable: () => boolean | undefined;
  expanded: Ref<string[]>;
  current: Ref<string | undefined>;
  selected: Ref<string[]>;
  expandAll: () => boolean | undefined;
  insertAt: () => string | undefined;
  /** Draw only the lines in view. */
  virtual: () => boolean | undefined;
  /** The spacer drawn before the first line, with `virtual`. */
  spacer: Ref<HTMLElement | undefined>;
}

/** A row as drawn, the place of the `insert` slot among them (`at` -1), or with `virtual` the room of rows left out between two (`gap`, in pixels). */
export interface TreeLine<T> {
  key: string;
  row?: TreeRow<T>;
  /** The index of the row in `rows`. */
  at: number;
  gap?: number;
}

export interface RowKeyActions<T> {
  activate: (row: TreeRow<T>) => void;
  menu: (event: KeyboardEvent, node: T) => void;
  /** Enter, where it does something else than open a branch or activate a leaf. */
  enter?: (row: TreeRow<T>) => void;
  /** Right on a leaf or an open branch, where that does not go to the first child. */
  into?: (row: TreeRow<T>) => void;
}

/** Rows selected from one to another, with Shift: the end moves, the anchor stays. */
interface Reach {
  anchor: string;
  end: string;
  /** What was selected before, when the rows are added to it. */
  base?: string[];
}

export function useTreeRows<T extends TreeItem>(options: TreeRowsOptions<T>) {
  const { root, expanded, current, selected } = options;
  const id = useId();

  const openSet = computed(() => new Set(expanded.value));
  const selectedSet = computed(() => new Set(selected.value));

  function childrenOf(node: T): readonly T[] | undefined {
    return node.children as readonly T[] | undefined;
  }

  /** Every node by key, with the key of its parent: to find a row's parent, and the ancestors to open when one is revealed. */
  const index = computed(() => {
    const map = new Map<string, { node: T; parent?: string }>();
    const walk = (nodes: readonly T[], parent?: string): void => {
      for (const node of nodes) {
        map.set(node.key, { node, parent });
        walk(childrenOf(node) ?? [], node.key);
      }
    };
    walk(options.nodes());
    return map;
  });

  const rows = computed(() => {
    const out: Array<TreeRow<T>> = [];
    const walk = (nodes: readonly T[], depth: number, parent?: string): void => {
      for (const [i, node] of nodes.entries()) {
        const children = childrenOf(node);
        const open =
          Boolean(children) &&
          Boolean(
            options.expandAll() || openSet.value.has(node.key) || options.insertAt() === node.key,
          );
        out.push({ node, depth, parent, position: i + 1, size: nodes.length, open });
        if (open) {
          walk(children!, depth + 1, node.key);
        }
      }
    };
    walk(options.nodes(), 0);
    return out;
  });

  /** The row the `insert` slot comes before, and its level; undefined when there is no slot to show. */
  const insertBefore = computed(() => {
    const key = options.insertAt();
    if (key === undefined) {
      return;
    }
    if (key === "") {
      return { at: 0, depth: 0 };
    }
    const at = rows.value.findIndex((row) => row.node.key === key);
    return at === -1 ? undefined : { at: at + 1, depth: rows.value[at]!.depth + 1 };
  });

  /** The index of each row in `rows`, by key. */
  const rowAt = computed(() => new Map(rows.value.map((row, at) => [row.node.key, at])));

  /** The rows, with the place of the `insert` slot among them. */
  const allLines = computed(() => {
    const out: Array<TreeLine<T>> = rows.value.map((row, at) => ({
      key: `row ${row.node.key}`,
      row,
      at,
    }));
    if (insertBefore.value) {
      out.splice(insertBefore.value.at, 0, { key: "insert", at: -1 });
    }
    return out;
  });

  /** The index of each row's line, by key. */
  const lineAt = computed(
    () =>
      new Map(
        allLines.value.flatMap((line, at) => (line.row ? [[line.row.node.key, at] as const] : [])),
      ),
  );

  /** Where Tab lands: the current row, or the first when none is current. */
  const tabStop = computed(() => {
    const key = current.value;
    return key !== undefined && rowAt.value.has(key) ? key : rows.value[0]?.node.key;
  });

  const virtualRows = useVirtualRows({
    enabled: options.virtual,
    count: () => allLines.value.length,
    root,
    spacer: options.spacer,
    line: options.row,
    // The row Tab lands on is always drawn: the keys, a focus inside it and a return from outside find it however far the page has scrolled.
    pinned: () => (tabStop.value === undefined ? undefined : lineAt.value.get(tabStop.value)),
  });

  /** The lines in the page: all of them, or with `virtual` those in view and the current one, with the room of the rest between. */
  const lines = computed(() =>
    options.virtual()
      ? virtualRows.slots.value.map((slot) =>
          typeof slot === "number" ? allLines.value[slot]! : { key: "gap", at: -1, gap: slot.gap },
        )
      : allLines.value,
  );

  /** Bring a row that may not be drawn into view, so that it is drawn after the next update. */
  function show(key: string): void {
    const at = options.virtual() ? lineAt.value.get(key) : undefined;
    if (at !== undefined) {
      virtualRows.show(at);
    }
  }

  /** The keys of the rows as drawn, in order. */
  const visibleKeys = computed(() => rows.value.map((row) => row.node.key));

  function rowId(key: string): string {
    return `r${id}-${key}`.replaceAll(/[^\w-]/g, (char) => `_${char.charCodeAt(0).toString(36)}`);
  }

  function rowElement(key: string): HTMLElement | null | undefined {
    return root.value?.querySelector<HTMLElement>(`#${rowId(key)}`);
  }

  function setOpen(key: string, open: boolean): void {
    if (openSet.value.has(key) !== open) {
      expanded.value = open ? [...expanded.value, key] : expanded.value.filter((k) => k !== key);
    }
  }

  function toggle(row: TreeRow<T>): void {
    // Every branch is open for now: it would change only once they are not.
    if (options.expandAll()) {
      return;
    }
    setOpen(row.node.key, !openSet.value.has(row.node.key));
  }

  function focusRow(key: string | undefined, scroll = true): void {
    if (key === undefined) {
      return;
    }
    current.value = key;
    // A row that is not drawn is brought into view first, or there is nothing to focus.
    show(key);
    void nextTick(() => {
      const element = rowElement(key);
      element?.focus({ preventScroll: true });
      if (scroll) {
        element?.scrollIntoView({ block: "nearest" });
      }
    });
  }

  /** Where PageUp or PageDown goes from the row at `at`: as many rows on as the view holds, less one, so one row stays in sight. */
  function pageFrom(at: number, down: boolean): number {
    const height = rowElement(rows.value[at]!.node.key)?.getBoundingClientRect().height;
    const view = root.value && viewOf(scrollerOf(root.value));
    const page =
      height && view ? Math.max(1, Math.floor((view.bottom - view.top) / height) - 1) : 10;
    return Math.min(rows.value.length - 1, Math.max(0, at + (down ? page : -page)));
  }

  /** The leaves at and below a node that can be ticked. */
  function leavesOf(node: T): string[] {
    const children = childrenOf(node);
    if (!children) {
      return node.disabled || node.unselectable ? [] : [node.key];
    }
    return children.flatMap((child) => leavesOf(child));
  }

  /** What each box shows, counted once for the whole tree. */
  const ticks = computed(() => {
    const map = new Map<string, TickState>();
    const count = (node: T): { all: number; ticked: number } => {
      const children = childrenOf(node);
      const sum = { all: 0, ticked: 0 };
      if (children) {
        for (const child of children) {
          const { all, ticked } = count(child);
          sum.all += all;
          sum.ticked += ticked;
        }
      } else if (!node.disabled && !node.unselectable) {
        sum.all = 1;
        sum.ticked = selectedSet.value.has(node.key) ? 1 : 0;
      }
      map.set(node.key, {
        // A leaf shows what it was given, even one that cannot be ticked here.
        checked: children
          ? sum.ticked > 0 && sum.ticked === sum.all
          : selectedSet.value.has(node.key),
        mixed: sum.ticked > 0 && sum.ticked < sum.all,
        ticked: sum.ticked,
        empty: sum.all === 0,
      });
      return sum;
    };
    for (const node of options.nodes()) {
      count(node);
    }
    return map;
  });

  function tickState(node: T): TickState {
    return ticks.value.get(node.key)!;
  }

  function tick(node: T, event?: Event): void {
    const leaves = leavesOf(node);
    if (leaves.length === 0) {
      return;
    }
    const all = leaves.every((key) => selectedSet.value.has(key));
    const next = new Set(selected.value);
    for (const key of leaves) {
      if (all) {
        next.delete(key);
      } else {
        next.add(key);
      }
    }
    selected.value = [...next];
    const box = event?.target as HTMLInputElement | undefined;
    if (box) {
      // The press changed the box itself; the parent may have kept another selection.
      void nextTick(() => {
        const state = ticks.value.get(node.key);
        box.checked = state?.checked ?? false;
        box.indeterminate = state?.mixed ?? false;
      });
    }
  }

  function select(keys: Iterable<string>): void {
    const next = new Set(keys);
    if (next.size !== selected.value.length || selected.value.some((key) => !next.has(key))) {
      selected.value = [...next];
    }
  }

  /** The leaves among these rows: what sweeping over them takes. */
  function swept(over: ReadonlyArray<TreeRow<T>>): string[] {
    return over
      .filter(({ node }) => !node.children && !node.disabled && !node.unselectable)
      .map(({ node }) => node.key);
  }

  let reach: Reach | undefined;
  // Going to a row any other way starts from there.
  watch(current, (key) => {
    if (reach?.end !== key) {
      reach = undefined;
    }
  });

  /** Select from the anchor to the row with this key. The anchor is the row it started `from`, until something else is done. */
  function extend(key: string, from: string | undefined, before = reach, add = false): void {
    const going = before?.end === from ? before : undefined;
    const at = rowAt.value;
    const anchor =
      [going?.anchor, from].find((candidate) => candidate !== undefined && at.has(candidate)) ??
      key;
    const [first, last] = [at.get(anchor)!, at.get(key)!].sort((a, b) => a - b) as [number, number];
    const base = add ? (going?.base ?? selected.value) : undefined;
    reach = { anchor, end: key, base };
    select([...(base ?? []), ...swept(rows.value.slice(first, last + 1))]);
  }

  /** Where the keyboard was when the pointer went down, which may have moved it; and by what. */
  let down: { current?: string; reach?: Reach; touch: boolean } | undefined;

  function onPointerdown(event: PointerEvent): void {
    down = { current: current.value, reach, touch: event.pointerType === "touch" };
  }

  /** A row was pressed. True when that only selected: a modifier was held. */
  function press(event: MouseEvent, row: TreeRow<T>): boolean {
    const { key } = row.node;
    const before = down ?? { current: current.value, reach, touch: false };
    down = undefined;
    current.value = key;
    if (!options.selectable()) {
      return false;
    }
    // Where a drag may begin, the press itself does not move the focus.
    rowElement(key)?.focus({ preventScroll: true });
    const add = event.ctrlKey || event.metaKey;
    if (event.shiftKey) {
      extend(key, before.current, before.reach, add);
      return true;
    }
    if (add) {
      reach = undefined;
      tick(row.node);
      return true;
    }
    // A finger has boxes to select with, and a press on a branch is about the branch.
    if (!before.touch && !row.node.children) {
      reach = undefined;
      select(swept([row]));
    }
    return false;
  }

  /** A key that selects, pressed on the row at `at`. False when it is not one. */
  function onSelectKey(event: KeyboardEvent, at: number): boolean {
    if (!options.selectable() || event.altKey) {
      return false;
    }
    if (event.ctrlKey || event.metaKey) {
      if (event.shiftKey || event.key.toLowerCase() !== "a") {
        return false;
      }
      reach = undefined;
      select(swept(rows.value));
    } else if (event.key === "Escape" && selected.value.length > 0) {
      reach = undefined;
      select([]);
      // Only the selection: what is around the rows (a dialog, a pane) stays open.
      event.stopPropagation();
    } else if (
      event.shiftKey &&
      ["ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)
    ) {
      const end = rows.value.length - 1;
      const to =
        event.key === "PageUp" || event.key === "PageDown"
          ? pageFrom(at, event.key === "PageDown")
          : { ArrowUp: Math.max(at - 1, 0), ArrowDown: Math.min(at + 1, end), Home: 0, End: end }[
              event.key
            ]!;
      const { key } = rows.value[to]!.node;
      extend(key, rows.value[at]!.node.key);
      focusRow(key);
    } else {
      return false;
    }
    event.preventDefault();
    return true;
  }

  let beforeDrag: string[] = [];
  let dragBase: string[] | undefined;
  let dragged: string[] = [];
  /** The lines the box touched last, with `virtual`: a move within them changes nothing. */
  let span = "";

  const { dragging, style: dragStyle } = useDragSelect(
    () => (options.selectable() ? root.value : undefined),
    {
      items: options.row,
      onStart: (event) => {
        beforeDrag = selected.value;
        dragBase = event.shiftKey || event.ctrlKey || event.metaKey ? beforeDrag : undefined;
        dragged = [];
        span = "";
      },
      onSelect: (items, _event, area) => {
        let touched: Array<TreeRow<T>>;
        if (options.virtual()) {
          // What is not drawn is found by where it would be.
          const [first, last] = virtualRows.linesIn(area) ?? [0, -1];
          if (span === `${first} ${last}`) {
            return;
          }
          span = `${first} ${last}`;
          touched = allLines.value
            .slice(first, last + 1)
            .flatMap((line) => (line.row ? [line.row] : []));
        } else {
          const ids = new Set(items.map((item) => item.id));
          touched = rows.value.filter(({ node }) => ids.has(rowId(node.key)));
        }
        dragged = touched.map(({ node }) => node.key);
        select([...(dragBase ?? []), ...swept(touched)]);
      },
      // The keyboard goes on from the last row.
      onEnd: () => {
        const end = dragged.at(-1);
        if (end !== undefined) {
          reach = { anchor: dragged[0]!, end, base: dragBase };
          focusRow(end, false);
        }
      },
      onCancel: () => select(beforeDrag),
    },
  );

  /** A key pressed on the row at `at`. One it knows is taken: its default is prevented. */
  function onRowKey(event: KeyboardEvent, at: number, actions: RowKeyActions<T>): void {
    const row = rows.value[at]!;
    const { node } = row;
    const children = childrenOf(node);
    const press = (): void => (children ? toggle(row) : actions.activate(row));
    switch (event.key) {
      case "ArrowDown": {
        focusRow(rows.value[at + 1]?.node.key);
        break;
      }
      case "ArrowUp": {
        focusRow(rows.value[at - 1]?.node.key);
        break;
      }
      case "Home": {
        focusRow(rows.value[0]?.node.key);
        break;
      }
      case "End": {
        focusRow(rows.value.at(-1)?.node.key);
        break;
      }
      case "PageUp":
      case "PageDown": {
        focusRow(rows.value[pageFrom(at, event.key === "PageDown")]?.node.key);
        break;
      }
      case "ArrowRight": {
        if (children && !row.open) {
          setOpen(node.key, true);
        } else if (actions.into) {
          actions.into(row);
        } else if (children) {
          focusRow(children[0]?.key);
        } else {
          return;
        }
        break;
      }
      case "ArrowLeft": {
        if (row.open && !options.expandAll()) {
          setOpen(node.key, false);
        } else {
          focusRow(row.parent);
        }
        break;
      }
      case "Enter": {
        if (actions.enter) {
          actions.enter(row);
        } else {
          press();
        }
        break;
      }
      case " ": {
        if (options.selectable()) {
          reach = undefined;
          tick(node);
        } else {
          press();
        }
        break;
      }
      case "*": {
        if (options.expandAll()) {
          break;
        }
        const siblings =
          row.parent === undefined
            ? options.nodes()
            : childrenOf(index.value.get(row.parent)!.node)!;
        const branches = siblings
          .filter((sibling) => sibling.children)
          .map((sibling) => sibling.key);
        expanded.value = [...new Set([...expanded.value, ...branches])];
        break;
      }
      case "ContextMenu": {
        actions.menu(event, node);
        break;
      }
      case "F10": {
        if (!event.shiftKey) {
          return;
        }
        actions.menu(event, node);
        break;
      }
      default: {
        return;
      }
    }
    event.preventDefault();
  }

  // A current row that is gone (deleted, filtered out) hands the stop to the first row.
  watch(index, (map) => {
    if (current.value !== undefined && !map.has(current.value)) {
      current.value = undefined;
    }
  });

  /** Make a row current and show it: open its ancestors, scroll it into view, and focus it unless `focus` is false. */
  function reveal(key: string, { focus = true }: { focus?: boolean } = {}): void {
    const ancestors: string[] = [];
    for (
      let parent = index.value.get(key)?.parent;
      parent !== undefined;
      parent = index.value.get(parent)?.parent
    ) {
      ancestors.push(parent);
    }
    expanded.value = [...new Set([...expanded.value, ...ancestors])];
    current.value = key;
    show(key);
    void nextTick(() => {
      const element = rowElement(key);
      element?.scrollIntoView({ block: "nearest" });
      if (focus) {
        element?.focus({ preventScroll: true });
      }
    });
  }

  /** Focus the current row, or the first. */
  function focus(): void {
    focusRow(tabStop.value, false);
  }

  return {
    rows,
    insertBefore,
    lines,
    before: virtualRows.before,
    after: virtualRows.after,
    tabStop,
    visibleKeys,
    rowId,
    rowElement,
    toggle,
    focusRow,
    tickState,
    tick,
    onPointerdown,
    press,
    onSelectKey,
    onRowKey,
    dragging,
    dragStyle,
    reveal,
    focus,
  };
}
