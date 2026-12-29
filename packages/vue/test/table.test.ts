import type { VueWrapper } from "@vue/test-utils";
import type { TableColumn, TableRow } from "../src";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";
import { RTable } from "../src";

interface Run extends TableRow {
  runs?: number;
  children?: Run[];
}

const columns: TableColumn[] = [
  { key: "name", title: "Name", sortable: true },
  { key: "id", title: "Id", width: "6rem", hideBelow: "md" },
  { key: "runs", title: "Runs", numeric: true, sortable: true, width: "fit" },
];
const flat: Run[] = [
  { key: "x", label: "x", runs: 3 },
  { key: "y", label: "y", runs: 1 },
];
const nested: Run[] = [
  {
    key: "a",
    label: "a",
    children: [
      { key: "a/b", label: "b", children: [{ key: "a/b/x", label: "x", runs: 3 }] },
      { key: "a/y", label: "y", runs: 1 },
      { key: "a/n", label: "n", unselectable: true },
    ],
  },
  { key: "c", label: "c", disabled: true },
];

let wrapper: VueWrapper<any>;
function make(props: Record<string, unknown> = {}, slots: Record<string, any> = {}): void {
  wrapper = mount(RTable as any, {
    attachTo: document.body,
    props: {
      columns,
      rows: nested,
      label: "Runs",
      sort: null,
      "onUpdate:sort": (value: unknown) => wrapper.setProps({ sort: value }),
      expanded: [],
      "onUpdate:expanded": (value: unknown) => wrapper.setProps({ expanded: value }),
      current: undefined,
      "onUpdate:current": (value: unknown) => wrapper.setProps({ current: value }),
      selected: [],
      "onUpdate:selected": (value: unknown) => wrapper.setProps({ selected: value }),
      ...props,
    },
    slots,
  });
}
afterEach(() => wrapper.unmount());

const rows = () => wrapper.findAll(".table__row");
const labels = () => rows().map((row) => row.find(".tree__label").text());
async function key(name: string, init: KeyboardEventInit = {}): Promise<void> {
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }),
  );
  await nextTick();
  await nextTick();
}
async function start(): Promise<void> {
  wrapper.vm.focus();
  await nextTick();
  await nextTick();
}
/** Where focus is: the row, and the cell in it or the text of the control. */
function place(): string {
  const at = document.activeElement as HTMLElement;
  const row = at.closest("tr")!;
  const name = row.querySelector(".tree__label")!.textContent;
  if (at === row) {
    return name;
  }
  return `${name} ${at.tagName === "TD" ? [...row.children].indexOf(at) : at.textContent}`;
}

const selected = () => wrapper.props("selected");
/** Rows 20px tall, from 0 down. */
async function layOut(): Promise<void> {
  await nextTick();
  wrapper.find("table").element.getBoundingClientRect = () => new DOMRect(0, 0, 200, 180);
  for (const [at, row] of rows().entries()) {
    row.element.getBoundingClientRect = () => new DOMRect(0, at * 20, 200, 20);
  }
}
function pointer(target: EventTarget, type: string, y: number, init: PointerEventInit = {}) {
  return target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      clientX: 50,
      clientY: y,
      pointerType: "mouse",
      ...init,
    }),
  );
}

describe("table", () => {
  it("is a grid while no row holds rows, and shows the fields of a row", () => {
    make({ rows: flat });
    const table = wrapper.find("table");
    expect(table.attributes("role")).toBe("grid");
    expect(table.attributes("aria-label")).toBe("Runs");
    expect(rows()[0]!.attributes("aria-level")).toBeUndefined();
    expect(wrapper.find(".tree__toggle").exists()).toBe(false);
    expect(rows().map((row) => row.findAll("td").map((cell) => cell.text()))).toEqual([
      ["x", "", "3"],
      ["y", "", "1"],
    ]);
    expect(wrapper.findAll("th").map((th) => th.classes().includes("table__num"))).toEqual([
      false,
      false,
      true,
    ]);
    expect(wrapper.findAll("th")[1]!.classes()).toContain("table__cell--md");
  });

  it("is a treegrid of flat rows, each with its level and place, once a row holds rows", () => {
    make({ expanded: ["a"] });
    expect(wrapper.find("table").attributes("role")).toBe("treegrid");
    expect(labels()).toEqual(["a", "b", "y", "n", "c"]);
    expect(rows().map((row) => row.attributes("aria-level"))).toEqual(["1", "2", "2", "2", "1"]);
    expect(rows().map((row) => row.attributes("aria-posinset"))).toEqual(["1", "1", "2", "3", "2"]);
    expect(rows().map((row) => row.attributes("aria-setsize"))).toEqual(["2", "3", "3", "3", "2"]);
    expect(rows().map((row) => row.attributes("aria-expanded"))).toEqual([
      "true",
      "false",
      undefined,
      undefined,
      undefined,
    ]);
    expect(rows().map((row) => row.attributes("tabindex"))).toEqual(["0", "-1", "-1", "-1", "-1"]);
  });

  it("goes through the orders of a column, figures largest first", async () => {
    make();
    const [name, runs] = wrapper.findAll(".table__sort");
    expect(wrapper.findAll("th").map((th) => th.attributes("aria-sort"))).toEqual([
      "none",
      undefined,
      "none",
    ]);
    await runs!.trigger("click");
    expect(wrapper.props("sort")).toEqual({ by: "runs", dir: "descending" });
    expect(wrapper.findAll("th")[2]!.attributes("aria-sort")).toBe("descending");
    await runs!.trigger("click");
    expect(wrapper.props("sort")).toEqual({ by: "runs", dir: "ascending" });
    await runs!.trigger("click");
    expect(wrapper.props("sort")).toBeNull();
    await name!.trigger("click");
    expect(wrapper.props("sort")).toEqual({ by: "name", dir: "ascending" });
    expect(labels()).toEqual(["a", "c"]);
  });

  it("makes a row current on a press, opens it by its arrow, and activates it on a double click", async () => {
    make({}, { actions: "<button>More</button>" });
    await rows()[0]!.trigger("click");
    expect(wrapper.props("current")).toBe("a");
    expect(rows()[0]!.classes()).toContain("is-current");
    expect(wrapper.props("expanded")).toEqual([]);
    await rows()[0]!.find(".tree__toggle").trigger("click");
    expect(wrapper.props("expanded")).toEqual(["a"]);
    await rows()[0]!.find(".tree__label").trigger("dblclick");
    await rows()[0]!.find("button").trigger("dblclick");
    await rows().at(-1)!.trigger("dblclick");
    expect(wrapper.emitted("activate")!.map(([row]) => (row as Run).key)).toEqual(["a"]);
  });

  it("moves over rows, and into their cells and back", async () => {
    make({}, { actions: "<button>More</button><button>Zoom</button>" });
    await start();
    expect(place()).toBe("a");
    await key("ArrowRight");
    expect(wrapper.props("expanded")).toEqual(["a"]);
    expect(place()).toBe("a");
    await key("ArrowRight");
    expect(place()).toBe("a More");
    await key("ArrowRight");
    expect(place()).toBe("a Zoom");
    await key("ArrowRight");
    expect(place()).toBe("a 1");
    await key("ArrowDown");
    expect(place()).toBe("b 1");
    expect(wrapper.props("current")).toBe("a/b");
    await key("End");
    expect(place()).toBe("b 2");
    await key("ArrowRight");
    expect(place()).toBe("b 2");
    await key("Enter");
    expect(wrapper.emitted("activate")!.map(([row]) => (row as Run).key)).toEqual(["a/b"]);
    await key("Home");
    expect(place()).toBe("b More");
    await key("Enter");
    expect(wrapper.emitted("activate")).toHaveLength(1);
    await key("ArrowLeft");
    expect(place()).toBe("b");
    await key("ArrowLeft");
    expect(place()).toBe("a");
    await key("ArrowLeft");
    expect(wrapper.props("expanded")).toEqual([]);
    await key("End");
    expect(place()).toBe("c");
    await key("Enter");
    expect(wrapper.emitted("activate")).toHaveLength(1);
  });

  it("leaves every key to a field in a cell", async () => {
    make({ rows: flat }, { "cell-id": '<input class="probe">' });
    await start();
    wrapper.find<HTMLInputElement>(".probe").element.focus();
    await key("ArrowDown");
    await key("ArrowLeft");
    expect((document.activeElement as HTMLElement).className).toBe("probe");
    expect(wrapper.props("current")).toBe("x");
  });

  it("ticks the rows in a row, leaving out what cannot be ticked", async () => {
    make({ selectable: true, expanded: ["a"] });
    const boxes = () => wrapper.findAll<HTMLInputElement>(".tree__check").map((box) => box.element);
    await start();
    await key(" ");
    expect(wrapper.props("selected")).toEqual(["a/b/x", "a/y"]);
    expect(boxes()[0]!.checked).toBe(true);
    await wrapper.findAll(".tree__check")[2]!.trigger("change");
    expect(wrapper.props("selected")).toEqual(["a/b/x"]);
    expect(boxes()[0]!.indeterminate).toBe(true);
    expect(boxes().map((box) => box.disabled)).toEqual([false, false, false, true, true]);
    expect(rows().map((row) => row.attributes("aria-selected"))).toEqual([
      "false",
      "true",
      "false",
      "false",
      "false",
    ]);
  });

  describe("selecting", () => {
    const many: Run[] = [
      { key: "p", label: "p" },
      {
        key: "a",
        label: "a",
        children: [
          { key: "a/x", label: "x" },
          { key: "a/n", label: "n", unselectable: true },
          { key: "a/y", label: "y" },
        ],
      },
      {
        key: "shut",
        label: "shut",
        children: [
          { key: "shut/1", label: "one" },
          { key: "shut/2", label: "two" },
        ],
      },
      { key: "off", label: "off", disabled: true },
      { key: "q", label: "q" },
      { key: "r", label: "r" },
    ];
    // p, a, x, n, y, shut, off, q, r
    const keys = ["p", "a", "a/x", "a/n", "a/y", "shut", "off", "q", "r"];
    const open = (props: Record<string, unknown> = {}, slots = {}) =>
      make({ rows: many, expanded: ["a"], selectable: true, ...props }, slots);
    const click = (row: string, init: MouseEventInit = {}) =>
      rows()[keys.indexOf(row)]!.trigger("click", init);
    async function drag(from: string, y: number, init: PointerEventInit = {}): Promise<void> {
      const at = keys.indexOf(from);
      pointer(rows()[at]!.find("td").element, "pointerdown", at * 20 + 10, init);
      pointer(globalThis, "pointermove", y, init);
      await nextTick();
    }

    it("takes one row on a press, adds one with ctrl or cmd, and all from the last one with shift", async () => {
      open();
      await click("q");
      expect(selected()).toEqual(["q"]);
      await click("p");
      expect(selected()).toEqual(["p"]);
      await click("r", { ctrlKey: true });
      await click("q", { metaKey: true });
      expect(selected()).toEqual(["p", "r", "q"]);
      await click("r", { ctrlKey: true });
      expect(selected()).toEqual(["p", "q"]);
      await click("a/y");
      await click("p", { shiftKey: true });
      expect(selected()).toEqual(["p", "a/x", "a/y"]);
      // From the same row, the other way.
      await click("q", { shiftKey: true });
      expect(selected()).toEqual(["a/y", "q"]);
      expect(wrapper.props("current")).toBe("q");
    });

    it("adds a stretch of rows with ctrl and shift", async () => {
      open();
      await click("p");
      await click("a/y", { ctrlKey: true });
      await click("r", { ctrlKey: true, shiftKey: true });
      expect(selected()).toEqual(["p", "a/y", "q", "r"]);
      await click("q", { ctrlKey: true, shiftKey: true });
      expect(selected()).toEqual(["p", "a/y", "q"]);
    });

    it("leaves the selection alone on a press on a row that holds rows, its arrow, or a button", async () => {
      open({ selected: ["q"] }, { actions: "<button>More</button>" });
      await click("a");
      await rows()[1]!.find(".tree__toggle").trigger("click");
      expect(wrapper.props("expanded")).toEqual([]);
      await rows()[0]!.find("button").trigger("click");
      expect(selected()).toEqual(["q"]);
      expect(wrapper.props("current")).toBe("p");
    });

    it("takes what is in a closed row only when pointed at, never in passing, and counts it there", async () => {
      open();
      await click("a/y");
      await click("q", { shiftKey: true });
      expect(selected()).toEqual(["a/y", "q"]);
      expect(wrapper.find(".badge").exists()).toBe(false);
      await click("shut", { ctrlKey: true });
      expect(selected()).toEqual(["a/y", "q", "shut/1", "shut/2"]);
      expect(rows()[5]!.find(".badge").text()).toBe("2");
    });

    it("selects on the way with shift, from where it started", async () => {
      open({ current: "a/x" });
      await start();
      await key("ArrowDown", { shiftKey: true });
      await key("ArrowDown", { shiftKey: true });
      expect(selected()).toEqual(["a/x", "a/y"]);
      expect(place()).toBe("y");
      await key("ArrowUp", { shiftKey: true });
      expect(selected()).toEqual(["a/x"]);
      await key("End", { shiftKey: true });
      expect(selected()).toEqual(["a/x", "a/y", "q", "r"]);
      await key("Home", { shiftKey: true });
      expect(selected()).toEqual(["p", "a/x"]);
    });

    it("keeps the selection while moving, and starts the next stretch from there", async () => {
      open();
      await start();
      await key(" ");
      await key("End");
      expect(selected()).toEqual(["p"]);
      await key(" ");
      expect(selected()).toEqual(["p", "r"]);
      await key("ArrowUp", { shiftKey: true });
      expect(selected()).toEqual(["q", "r"]);
    });

    it("takes every row drawn with ctrl+a, and none with esc, which it leaves alone after that", async () => {
      open();
      const heard: string[] = [];
      const listen = (event: KeyboardEvent): void => void heard.push(event.key);
      globalThis.addEventListener("keydown", listen);
      await start();
      await key("a", { ctrlKey: true });
      expect(selected()).toEqual(["p", "a/x", "a/y", "q", "r"]);
      heard.length = 0;
      await key("Escape");
      expect(selected()).toEqual([]);
      expect(heard).toEqual([]);
      await key("Escape");
      expect(heard).toEqual(["Escape"]);
      globalThis.removeEventListener("keydown", listen);
    });

    it("selects nothing without selectable", async () => {
      open({ selectable: undefined });
      await click("p");
      await click("q", { shiftKey: true });
      await key("ArrowUp", { shiftKey: true });
      await key("a", { ctrlKey: true });
      expect(selected()).toEqual([]);
      expect(rows()[0]!.attributes("aria-selected")).toBeUndefined();
    });

    it("leaves the selection to the boxes when a finger presses a row", async () => {
      open({ selected: ["q"] });
      pointer(rows()[0]!.element, "pointerdown", 10, { pointerType: "touch" });
      await click("p");
      expect(wrapper.props("current")).toBe("p");
      expect(selected()).toEqual(["q"]);
    });

    it("selects the rows a dragged box touches, and goes on from them with shift", async () => {
      open({ selected: ["p"] });
      await layOut();
      await drag("a/x", 145);
      expect(document.querySelector("body > .drag-select")).not.toBeNull();
      expect(selected()).toEqual(["a/x", "a/y", "q"]);
      pointer(globalThis, "pointermove", 85);
      await nextTick();
      expect(selected()).toEqual(["a/x", "a/y"]);
      pointer(globalThis, "pointerup", 85);
      await click("r");
      expect(selected()).toEqual(["a/x", "a/y"]);
      await nextTick();
      expect(document.querySelector(".drag-select")).toBeNull();
      expect(place()).toBe("y");
      await key("ArrowUp", { shiftKey: true });
      expect(selected()).toEqual(["a/x"]);
    });

    it("adds to the selection when dragged with ctrl, and puts it back on esc", async () => {
      open({ selected: ["p"] });
      await layOut();
      await drag("q", 175, { ctrlKey: true });
      expect(selected()).toEqual(["p", "q", "r"]);
      await key("Escape");
      expect(selected()).toEqual(["p"]);
      pointer(globalThis, "pointermove", 60);
      pointer(globalThis, "pointerup", 60);
      expect(selected()).toEqual(["p"]);
    });

    it("does not drag from a control, nor for a few pixels", async () => {
      open({}, { actions: "<button>More</button>" });
      await layOut();
      pointer(rows()[0]!.find("button").element, "pointerdown", 10);
      pointer(globalThis, "pointermove", 100);
      pointer(globalThis, "pointerup", 100);
      await drag("p", 12);
      pointer(globalThis, "pointerup", 12);
      expect(selected()).toEqual([]);
    });
  });

  it("shows the insert slot at the head of a row, opening it", () => {
    make({ insertAt: "a" }, { insert: '<input aria-label="New">' });
    expect(
      wrapper
        .findAll("tbody tr")
        .map((row) =>
          row.find(".tree__label").exists() ? row.find(".tree__label").text() : "insert",
        ),
    ).toEqual(["a", "insert", "b", "y", "n", "c"]);
    expect(wrapper.find(".table__insert td").attributes("colspan")).toBe("3");
  });

  it("opens every row with expandall, and reveals one that is closed away", async () => {
    make({ expandAll: true });
    expect(labels()).toEqual(["a", "b", "x", "y", "n", "c"]);
    expect(wrapper.props("expanded")).toEqual([]);
    await wrapper.setProps({ expandAll: false });
    wrapper.vm.reveal("a/b/x");
    await nextTick();
    await nextTick();
    expect(wrapper.props("expanded")).toEqual(["a/b", "a"]);
    expect(place()).toBe("x");
    expect(wrapper.vm.visibleKeys).toEqual(["a", "a/b", "a/b/x", "a/y", "a/n", "c"]);
  });

  it("asks for a menu on a right click, and from the keyboard on a row or a cell", async () => {
    make({ rows: flat });
    await rows()[1]!.trigger("contextmenu");
    await start();
    await key("F10", { shiftKey: true });
    await key("ArrowRight");
    await key("ContextMenu");
    expect(wrapper.emitted("menu")!.map(([, row]) => (row as Run).key)).toEqual(["y", "y", "y"]);
  });
});
