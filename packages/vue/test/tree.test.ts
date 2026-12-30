import type { TreeNode } from "../src";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { nextTick } from "vue";
import { RTree } from "../src";

const nodes: TreeNode[] = [
  {
    key: "a",
    label: "a",
    children: [
      { key: "a/b", label: "b", children: [{ key: "a/b/x", label: "x" }] },
      { key: "a/y", label: "y" },
    ],
  },
  { key: "c", label: "c", children: [] },
  { key: "z", label: "z" },
];

function make(props: Record<string, unknown> = {}) {
  const wrapper = mount(RTree, {
    attachTo: document.body,
    props: {
      nodes: nodes,
      label: "Files",
      expanded: [] as string[],
      "onUpdate:expanded": (value: string[]) => wrapper.setProps({ expanded: value }),
      current: undefined as string | undefined,
      "onUpdate:current": (value: string | undefined) => wrapper.setProps({ current: value }),
      selected: [] as string[],
      "onUpdate:selected": (value: string[]) => wrapper.setProps({ selected: value }),
      ...props,
    },
  });
  return wrapper;
}

const labels = (wrapper: ReturnType<typeof make>) =>
  wrapper.findAll("[role=treeitem]").map((row) => row.find(".tree__label").text());

describe("tree", () => {
  it("is a tree of flat rows, each with its level, place and whether it is open", () => {
    const wrapper = make({ expanded: ["a"] });
    expect(wrapper.attributes("role")).toBe("tree");
    expect(wrapper.attributes("aria-label")).toBe("Files");
    const rows = wrapper.findAll("[role=treeitem]");
    expect(labels(wrapper)).toEqual(["a", "b", "y", "c", "z"]);
    expect(rows.map((row) => row.attributes("aria-level"))).toEqual(["1", "2", "2", "1", "1"]);
    expect(rows.map((row) => row.attributes("aria-expanded"))).toEqual([
      "true",
      "false",
      undefined,
      "false",
      undefined,
    ]);
    expect(rows.map((row) => row.attributes("aria-posinset"))).toEqual(["1", "1", "2", "2", "3"]);
    expect(rows.map((row) => row.attributes("tabindex"))).toEqual(["0", "-1", "-1", "-1", "-1"]);
    wrapper.unmount();
  });

  it("opens and closes a branch on click, and activates a leaf", async () => {
    const wrapper = make();
    await wrapper.findAll("[role=treeitem]")[0]!.trigger("click");
    expect(wrapper.props("expanded")).toEqual(["a"]);
    expect(labels(wrapper)).toEqual(["a", "b", "y", "c", "z"]);
    await wrapper.findAll("[role=treeitem]")[2]!.trigger("click");
    expect(wrapper.emitted("activate")![0]![0]).toMatchObject({ key: "a/y" });
    expect(wrapper.props("current")).toBe("a/y");
    await wrapper.findAll("[role=treeitem]")[0]!.trigger("click");
    expect(labels(wrapper)).toEqual(["a", "c", "z"]);
    wrapper.unmount();
  });

  it("moves with the arrow keys: down, into a branch, out to its parent", async () => {
    const wrapper = make({ current: "a" });
    const key = async (name: string) => {
      const row = wrapper.find(`[role=treeitem][tabindex="0"]`);
      await row.trigger("keydown", { key: name });
      await nextTick();
    };
    await key("ArrowRight");
    expect(wrapper.props("expanded")).toEqual(["a"]);
    await key("ArrowRight");
    expect(wrapper.props("current")).toBe("a/b");
    await key("ArrowRight");
    await key("ArrowRight");
    expect(wrapper.props("current")).toBe("a/b/x");
    expect(document.activeElement?.textContent).toContain("x");
    await key("ArrowLeft");
    expect(wrapper.props("current")).toBe("a/b");
    await key("ArrowLeft");
    expect(wrapper.props("expanded")).toEqual(["a"]);
    await key("ArrowDown");
    expect(wrapper.props("current")).toBe("a/y");
    await key("End");
    expect(wrapper.props("current")).toBe("z");
    await key("Enter");
    expect(wrapper.emitted("activate")![0]![0]).toMatchObject({ key: "z" });
    await key("Home");
    await key("*");
    expect(wrapper.props("expanded")).toEqual(["a", "c"]);
    wrapper.unmount();
  });

  it("ticks leaves, and a branch ticks every leaf in it", async () => {
    const wrapper = make({ expanded: ["a", "a/b"], selectable: true });
    expect(wrapper.attributes("aria-multiselectable")).toBe("true");
    const boxes = () => wrapper.findAll<HTMLInputElement>(".tree__check");
    await boxes()[0]!.trigger("change");
    expect(wrapper.props("selected")).toEqual(["a/b/x", "a/y"]);
    expect(boxes()[0]!.element.checked).toBe(true);
    await boxes()[2]!.trigger("change");
    expect(wrapper.props("selected")).toEqual(["a/y"]);
    expect(boxes()[0]!.element.indeterminate).toBe(true);
    expect(boxes()[4]!.element.disabled).toBe(true);
    wrapper.unmount();
  });

  it("selects with a press and a modifier without opening or activating, and with shift and the arrows", async () => {
    const wrapper = make({ expanded: ["a"], selectable: true });
    const rows = () => wrapper.findAll("[role=treeitem]");
    await rows()[2]!.trigger("click");
    expect(wrapper.props("selected")).toEqual(["a/y"]);
    expect(wrapper.emitted("activate")).toHaveLength(1);
    // A closed branch pressed with Ctrl gives every leaf in it; passed over, none.
    await rows()[1]!.trigger("click", { ctrlKey: true });
    expect(wrapper.props("selected")).toEqual(["a/y", "a/b/x"]);
    expect(rows()[1]!.find(".badge").text()).toBe("1");
    await rows()[4]!.trigger("click", { shiftKey: true });
    expect(wrapper.props("selected")).toEqual(["a/y", "z"]);
    expect(wrapper.props("expanded")).toEqual(["a"]);
    expect(wrapper.emitted("activate")).toHaveLength(1);
    await rows()[4]!.trigger("keydown", { key: "Home", shiftKey: true });
    expect(wrapper.props("selected")).toEqual([]);
    await rows()[0]!.trigger("keydown", { key: "a", ctrlKey: true });
    expect(wrapper.props("selected")).toEqual(["a/y", "z"]);
    await rows()[0]!.find(".tree__toggle").trigger("click");
    expect(wrapper.props("expanded")).toEqual([]);
    expect(rows()[0]!.find(".badge").text()).toBe("1");
    wrapper.unmount();
  });

  it("opens every branch with expandall, leaving expanded as it was", () => {
    const wrapper = make({ expandAll: true });
    expect(labels(wrapper)).toEqual(["a", "b", "x", "y", "c", "z"]);
    expect(wrapper.props("expanded")).toEqual([]);
    wrapper.unmount();
  });

  it("shows the insert slot at the head of a branch, opening it", () => {
    const wrapper = mount(RTree, {
      props: { nodes, label: "Files", insertAt: "a" },
      slots: { insert: '<input class="input" aria-label="New">' },
    });
    const children = [...wrapper.element.children].map(
      (element) => element.querySelector(".tree__label")?.textContent ?? "insert",
    );
    expect(children).toEqual(["a", "insert", "b", "y", "c", "z"]);
  });

  it("reveals a node: its ancestors open, and it becomes current", async () => {
    const wrapper = make();
    (wrapper.vm as unknown as { reveal: (key: string) => void }).reveal("a/b/x");
    await nextTick();
    expect(wrapper.props("expanded")).toEqual(["a/b", "a"]);
    expect(wrapper.props("current")).toBe("a/b/x");
    wrapper.unmount();
  });

  it("asks for a menu on a right click and from the keyboard", async () => {
    const wrapper = make();
    await wrapper.findAll("[role=treeitem]")[2]!.trigger("contextmenu");
    await wrapper.findAll("[role=treeitem]")[2]!.trigger("keydown", { key: "F10", shiftKey: true });
    expect(wrapper.emitted("menu")!.map(([, node]) => node.key)).toEqual(["z", "z"]);
    wrapper.unmount();
  });
});
