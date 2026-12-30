import type { TreeNode } from "../src";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import {
  RCalendar,
  RDropzone,
  REditable,
  RNumberField,
  RPagination,
  RPinField,
  RRating,
  RSegmented,
  RTable,
  RTagField,
  RTimeField,
  RTree,
  useDragSelect,
  useRovingFocus,
  useSortable,
} from "../src";

const mounted: Array<{ unmount: () => void }> = [];

afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = "";
});

/** Mounts a component with a v-model the parent keeps only where `accept` lets it. */
function field(
  component: any,
  value: unknown,
  props: Record<string, unknown> = {},
  accept: (next: any) => boolean = () => true,
) {
  const wrapper: any = mount(component, {
    attachTo: document.body,
    props: {
      label: "Field",
      modelValue: value,
      "onUpdate:modelValue": (next: unknown) => {
        if (accept(next)) {
          wrapper.setProps({ modelValue: next });
        }
      },
      ...props,
    },
  });
  mounted.push(wrapper);
  return wrapper;
}

function show(render: () => any, setup: () => void = () => {}) {
  const wrapper = mount(
    defineComponent({
      setup() {
        setup();
        return render;
      },
    }),
    { attachTo: document.body },
  );
  mounted.push(wrapper);
  return wrapper;
}

function press(target: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

function pointer(target: EventTarget, type: string, y: number, init: PointerEventInit = {}): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      clientX: 10,
      clientY: y,
      pointerId: 1,
      pointerType: "mouse",
      ...init,
    }),
  );
}

const text = (wrapper: any): string => wrapper.find("input").element.value;

describe("a value the parent refuses", () => {
  it("a number field shows the number kept after a step", async () => {
    const wrapper = field(RNumberField, 3, {}, (next) => next <= 3);
    await wrapper.find("input").trigger("keydown", { key: "ArrowUp" });
    await nextTick();
    expect(text(wrapper)).toBe("3");
  });

  it("a time field shows the time kept", async () => {
    const wrapper = field(RTimeField, "11:00", { locale: "en-GB" }, () => false);
    await wrapper.find("input").setValue("10:00");
    await wrapper.find("input").trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(text(wrapper)).toBe("11:00");
  });

  it("a pin field holds the characters its boxes show", async () => {
    const wrapper = field(RPinField, "12", {}, (next) => !next.includes("9"));
    await wrapper.find("input").setValue("129");
    await nextTick();
    expect(text(wrapper)).toBe("12");
  });

  it.each([
    ["tree", RTree, "nodes"],
    ["table", RTable, "rows"],
  ])("a box of a %s shows the selection kept", async (_name, component: any, rows) => {
    const wrapper = mount(component, {
      props: {
        label: "Rows",
        columns: [{ key: "label", title: "Name" }],
        [rows]: [{ key: "a", label: "a" }],
        selectable: true,
        selected: [],
        "onUpdate:selected": () => {},
      } as any,
    });
    mounted.push(wrapper);
    const box = wrapper.find<HTMLInputElement>(".tree__check").element;
    box.checked = true;
    box.dispatchEvent(new Event("change", { bubbles: true }));
    await nextTick();
    expect(wrapper.emitted("update:selected")).toEqual([[["a"]]]);
    expect(box.checked).toBe(false);
  });
});

describe("rtimefield", () => {
  it("reads a time as it writes it where the word for the half of the day has a space in it", async () => {
    const wrapper = field(RTimeField, "21:30", { locale: "es-CO" });
    expect(text(wrapper)).toMatch(/p\.\sm\./);
    await wrapper.find("input").setValue(text(wrapper).replace("30", "45"));
    await wrapper.find("input").trigger("keydown", { key: "Enter" });
    expect(wrapper.props("modelValue")).toBe("21:45");
  });
});

describe("rtagfield", () => {
  const tags = (props = {}) => field(RTagField, ["a"], { removeLabel: "Remove", ...props });

  it("never makes a tag with the comma that ended a refused one", async () => {
    const wrapper = tags();
    await wrapper.find("input").setValue("a,");
    expect(wrapper.find("input").attributes("aria-invalid")).toBe("true");
    await wrapper.find("input").trigger("keydown", { key: "Enter" });
    expect(wrapper.props("modelValue")).toEqual(["a"]);
    await wrapper.find("input").setValue("a,b");
    await wrapper.find("input").trigger("keydown", { key: "Enter" });
    expect(wrapper.props("modelValue")).toEqual(["a", "b"]);
  });

  it("leaves the pasted values it refused in the field", async () => {
    const wrapper = tags({ validate: (value: string) => value !== "bad" });
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: { getData: () => "b\nbad\nc" } });
    wrapper.find("input").element.dispatchEvent(event);
    await nextTick();
    await nextTick();
    expect(wrapper.props("modelValue")).toEqual(["a", "b", "c"]);
    expect(text(wrapper)).toBe("bad");
    expect(wrapper.find("input").attributes("aria-invalid")).toBe("true");
  });
});

describe("rrating", () => {
  it("shows the rating, not the mark under the pointer, once it is disabled", async () => {
    const wrapper = field(RRating, 2);
    await wrapper.findAll(".rating__mark")[4]!.trigger("mousemove");
    await wrapper.setProps({ disabled: true });
    expect(wrapper.findAll(".rating__mark")[4]!.attributes("style")).toContain("0%");
    expect(wrapper.findAll(".rating__mark")[4]!.attributes("style")).not.toContain("100%");
  });
});

describe("rcalendar", () => {
  it("can be reached with the keyboard when the month it is on cannot be chosen", async () => {
    const wrapper = field(RCalendar, "2026-03-01", {
      unit: "month",
      locale: "en",
      disabledDate: (date: string) => date === "2026-03-01" || date === "2026-04-01",
    });
    const stop = wrapper.find('.calendar__month[tabindex="0"]');
    stop.element.focus();
    expect(document.activeElement).toBe(stop.element);
    expect(stop.attributes("disabled")).toBeUndefined();
    await stop.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    press(document.activeElement!, "ArrowRight");
    await nextTick();
    await nextTick();
    expect(document.activeElement?.getAttribute("aria-label")).toContain("April");
  });
});

describe("reditable", () => {
  it("does not put back the old text over one that came while the field was open", async () => {
    const wrapper = field(REditable, "Old");
    await wrapper.find("button").trigger("click");
    await wrapper.setProps({ modelValue: "New" });
    await wrapper.find("input").trigger("blur");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.text()).toBe("New");
  });
});

describe("rdropzone", () => {
  it("is let go when the files leave it after moving over it", async () => {
    const wrapper = mount(RDropzone, { props: { label: "Add" } });
    for (const type of ["dragenter", "dragover", "dragover", "dragover", "dragleave"]) {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", { value: { files: [], types: ["Files"] } });
      wrapper.element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(type !== "dragleave");
    }
    await nextTick();
    expect(wrapper.classes()).not.toContain("is-over");
  });
});

describe("rsegmented", () => {
  it("leaves the arrows with a modifier to the browser", async () => {
    const options = ["a", "b"].map((value) => ({ value, label: value }));
    const wrapper = field(RSegmented, "a", { options });
    const event = press(wrapper.find('[role="radio"]').element, "ArrowLeft", { altKey: true });
    expect(event.defaultPrevented).toBe(false);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });
});

describe("userovingfocus", () => {
  it("leaves alone a key a control in the group has taken", async () => {
    const el = ref<HTMLElement>();
    show(
      () =>
        h("div", { ref: el }, [
          h("button", { id: "a", onKeydown: (event: Event) => event.preventDefault() }),
          h("button", { id: "b" }),
        ]),
      () => useRovingFocus(el, { orientation: "vertical" }),
    );
    await nextTick();
    document.querySelector<HTMLElement>("#a")!.focus();
    press(document.activeElement!, "ArrowDown");
    expect(document.activeElement?.id).toBe("a");
  });
});

describe("usesortable", () => {
  async function list() {
    const items = ref(["a", "b", "c", "d"]);
    const disabled = ref(false);
    const onMove = vi.fn();
    const el = ref<HTMLElement>();
    show(
      () =>
        h(
          "ul",
          { ref: el },
          items.value.map((item) => h("li", { key: item, class: "row", id: item })),
        ),
      () => useSortable(el, { items: ".row", disabled, onMove }),
    );
    await nextTick();
    for (const [i, row] of [...document.querySelectorAll(".row")].entries()) {
      row.getBoundingClientRect = () => new DOMRect(0, i * 20, 100, 20);
    }
    pointer(document.querySelector("#b")!, "pointerdown", 30);
    pointer(globalThis, "pointermove", 75);
    return { items, disabled, onMove };
  }

  it("moves nothing when the items changed during the drag", async () => {
    const { items, onMove } = await list();
    // Another item went: the places the drag counted are no longer theirs.
    items.value = ["b", "c", "d"];
    await nextTick();
    pointer(globalThis, "pointerup", 75);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("still moves when items were only added after the others", async () => {
    const { items, onMove } = await list();
    items.value = [...items.value, "e"];
    await nextTick();
    pointer(globalThis, "pointerup", 75);
    expect(onMove.mock.calls).toEqual([[1, 3]]);
  });

  it("moves nothing when it was disabled during the drag", async () => {
    const { disabled, onMove } = await list();
    disabled.value = true;
    pointer(globalThis, "pointerup", 75);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("follows only the pointer that began the drag", async () => {
    const { onMove } = await list();
    pointer(globalThis, "pointermove", 5, { pointerId: 2 });
    pointer(globalThis, "pointerup", 5, { pointerId: 2 });
    expect(onMove).not.toHaveBeenCalled();
    pointer(globalThis, "pointerup", 75);
    expect(onMove.mock.calls).toEqual([[1, 3]]);
  });
});

describe("usedragselect", () => {
  it("gives the drag up when the browser takes the pointer", async () => {
    const el = ref<HTMLElement>();
    const onEnd = vi.fn();
    const onCancel = vi.fn();
    show(
      () => h("div", { ref: el }, [h("i", { class: "photo" })]),
      () => useDragSelect(el, { items: ".photo", onSelect: () => {}, onEnd, onCancel }),
    );
    await nextTick();
    pointer(el.value!, "pointerdown", 0, { pointerType: "pen" });
    pointer(globalThis, "pointercancel", 0, { pointerType: "pen" });
    expect(onCancel).not.toHaveBeenCalled();
    pointer(el.value!, "pointerdown", 0, { pointerType: "pen" });
    pointer(globalThis, "pointermove", 50, { pointerType: "pen" });
    pointer(globalThis, "pointercancel", 0, { pointerType: "pen" });
    expect(onEnd).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

describe("virtual rows", () => {
  it.each([
    ["tree", RTree, "nodes"],
    ["table", RTable, "rows"],
  ])("a %s draws what is left when most of its rows go", async (_name, component: any, rows) => {
    const many: TreeNode[] = Array.from({ length: 500 }, (_, i) => ({
      key: `n${i}`,
      label: `Node ${i}`,
    }));
    const wrapper = mount(component, {
      attachTo: document.body,
      props: {
        label: "Nodes",
        columns: [{ key: "label", title: "Name" }],
        virtual: true,
        [rows]: many,
      } as any,
    });
    mounted.push(wrapper);
    await nextTick();
    await wrapper.setProps({ [rows]: many.slice(0, 3) });
    await nextTick();
    expect(wrapper.findAll(".tree__label").map((row) => row.text())).toEqual([
      "Node 0",
      "Node 1",
      "Node 2",
    ]);
  });
});

describe("a tag field", () => {
  it("hands the focus to its last tag when the last one it takes hides the field", async () => {
    const wrapper = field(RTagField, ["a"], { removeLabel: "Remove", max: 2 });
    const input = wrapper.find("input");
    input.element.focus();
    await input.setValue("b");
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();
    const buttons = wrapper.findAll("button");
    expect(buttons).toHaveLength(2);
    expect(document.activeElement).toBe(buttons[1]!.element);
  });

  it("does not eat its tags while Backspace is held", async () => {
    const wrapper = field(RTagField, ["a", "b"], { removeLabel: "Remove" });
    const input = wrapper.find("input");
    await input.trigger("keydown", { key: "Backspace", repeat: true });
    expect(wrapper.props("modelValue")).toEqual(["a", "b"]);
    await input.trigger("keydown", { key: "Backspace" });
    expect(wrapper.props("modelValue")).toEqual(["a"]);
  });
});

describe("the pages of a list, as links", () => {
  it("stay where they are when one is opened in a new tab", async () => {
    const wrapper = field(RPagination, 1, { count: 5, href: (page: number) => `#${page}` });
    const link = wrapper.find('a[href="#3"]');
    for (const key of ["ctrlKey", "metaKey", "shiftKey"]) {
      await link.trigger("click", { [key]: true });
    }
    expect(wrapper.props("modelValue")).toBe(1);
    await link.trigger("click");
    expect(wrapper.props("modelValue")).toBe(3);
  });
});

describe("a tree with every branch open for a search", () => {
  it("does not change which branches are open after it", async () => {
    const onExpanded = vi.fn();
    const nodes = [{ key: "a", label: "A", children: [{ key: "b", label: "B" }] }];
    const wrapper = mount(RTree, {
      attachTo: document.body,
      props: { nodes, label: "Tree", expandAll: true, "onUpdate:expanded": onExpanded },
    });
    mounted.push(wrapper);
    const row = wrapper.find("[role=treeitem]");
    await row.trigger("click");
    await wrapper.find(".tree__toggle").trigger("click");
    await row.trigger("keydown", { key: "*" });
    expect(onExpanded).not.toHaveBeenCalled();
  });
});

describe("a toolbar with a control hidden by a stylesheet", () => {
  it("passes over it", async () => {
    const bar = ref<HTMLElement>();
    show(
      () =>
        h("div", { ref: bar }, [
          h("button", { id: "x", style: "display: none" }),
          h("button", { id: "y" }),
          h("button", { id: "z" }),
        ]),
      () => useRovingFocus(bar),
    );
    await nextTick();
    const [y, z] = ["y", "z"].map((id) => document.getElementById(id)!);
    expect(y!.tabIndex).toBe(0);
    z!.focus();
    z!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(document.activeElement).toBe(y);
  });
});
