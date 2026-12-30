import type { SegmentedOption } from "../src";
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref, withDirectives } from "vue";
import {
  RButton,
  RDropzone,
  RResizeHandle,
  RSecretField,
  RSegmented,
  RSwitch,
  RTabs,
  schemeScript,
  useAutosize,
  useScheme,
  vTooltip,
} from "../src";

type View = "list" | "grid" | "table";

const views: SegmentedOption<View>[] = [
  { value: "list", label: "List" },
  { value: "grid", label: "Grid" },
  { value: "table", label: "Table", icon: "i-table", iconOnly: true },
];

describe("segmented", () => {
  it("is a radio group named by its label, with one tab stop on the chosen option", () => {
    const wrapper = mount(RSegmented<View>, {
      props: { options: views, label: "View", modelValue: "grid" },
    });
    expect(wrapper.attributes("role")).toBe("radiogroup");
    expect(wrapper.attributes("aria-label")).toBe("View");
    const radios = wrapper.findAll("[role=radio]");
    expect(radios.map((radio) => radio.attributes("aria-checked"))).toEqual([
      "false",
      "true",
      "false",
    ]);
    expect(radios.map((radio) => radio.attributes("tabindex"))).toEqual(["-1", "0", "-1"]);
  });

  it("puts the tab stop on the first option when none is chosen", () => {
    const wrapper = mount(RSegmented<View>, {
      props: { options: views, label: "View", modelValue: null },
    });
    expect(wrapper.findAll("[role=radio]").map((radio) => radio.attributes("tabindex"))).toEqual([
      "0",
      "-1",
      "-1",
    ]);
  });

  it("names an icon-only option by its label", () => {
    const wrapper = mount(RSegmented<View>, {
      props: { options: views, label: "View", modelValue: "list" },
    });
    const table = wrapper.findAll("[role=radio]")[2]!;
    expect(table.attributes("aria-label")).toBe("Table");
    expect(table.text()).toBe("");
  });

  it("chooses on click", async () => {
    const wrapper = mount(RSegmented<View>, {
      props: { options: views, label: "View", modelValue: "list" },
    });
    await wrapper.findAll("[role=radio]")[1]!.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([["grid"]]);
  });

  it("moves and chooses with the arrow keys, wrapping at the ends", async () => {
    const wrapper = mount(RSegmented<View>, {
      attachTo: document.body,
      props: { options: views, label: "View", modelValue: "list" },
    });
    const radios = wrapper.findAll("[role=radio]");
    await radios[0]!.trigger("keydown", { key: "ArrowRight" });
    await radios[0]!.trigger("keydown", { key: "ArrowLeft" });
    await radios[2]!.trigger("keydown", { key: "Home" });
    await radios[0]!.trigger("keydown", { key: "End" });
    expect(wrapper.emitted("update:modelValue")).toEqual([
      ["grid"],
      ["table"],
      ["list"],
      ["table"],
    ]);
    expect(document.activeElement).toBe(radios[2]!.element);
    wrapper.unmount();
  });

  it("takes numbers, and sets many options in a grid", async () => {
    const options = [1, 2, 3, 4, 5, 6].map((value) => ({ value, label: `×${value}` }));
    const wrapper = mount(RSegmented<number>, {
      props: { options, label: "Speed", modelValue: 1, columns: 3 },
    });
    expect(wrapper.attributes("style")).toContain("--columns: 3");
    await wrapper.findAll("[role=radio]")[4]!.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[5]]);
  });
});

describe("icons", () => {
  it("draws a class as a span and a component as itself, both hidden from a screen reader", async () => {
    const wrapper = mount(RButton, { props: { label: "Play", icon: "i-play" } });
    expect(wrapper.find("span.i-play").attributes("aria-hidden")).toBe("true");
    await wrapper.setProps({ icon: () => h("svg", { viewBox: "0 0 24 24" }) });
    expect(wrapper.find(".glyph[aria-hidden=true] > svg").exists()).toBe(true);
  });

  it("draws a component kept in a reactive list without a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const options = ref([
      { value: "map", label: "Map", icon: defineComponent({ render: () => h("svg") }) },
    ]);
    const wrapper = mount(RSegmented, {
      props: { options: options.value as any, label: "View", modelValue: "map" },
    });
    expect(wrapper.find(".segmented__icon.glyph > svg").exists()).toBe(true);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("switch", () => {
  it("is a switch that flips its model", async () => {
    const wrapper = mount(RSwitch, { props: { modelValue: false, label: "Notifications" } });
    expect(wrapper.attributes("role")).toBe("switch");
    expect(wrapper.attributes("aria-checked")).toBe("false");
    expect(wrapper.attributes("aria-label")).toBe("Notifications");
    await wrapper.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[true]]);
  });

  it("does nothing when disabled", async () => {
    const wrapper = mount(RSwitch, { props: { modelValue: false, disabled: true } });
    await wrapper.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });
});

type Part = "general" | "providers" | "sandbox";

const parts = [
  { value: "general", label: "General" },
  { value: "providers", label: "Providers", note: "3" },
  { value: "sandbox", label: "Sandbox", disabled: true },
] as const;

function generalPart(): string {
  return "General part";
}

function partOf({ value }: { value: Part }): string {
  return `Part of ${value}`;
}

/** Tabs whose v-model is kept by a host, as it is in an app. */
function mountTabs(initial: Part = "general") {
  const value = ref<Part>(initial);
  function render() {
    return h(
      RTabs<Part>,
      {
        options: parts,
        label: "Settings",
        modelValue: value.value,
        "onUpdate:modelValue": (next: Part) => (value.value = next),
      },
      { general: generalPart, default: partOf },
    );
  }
  const wrapper = mount(defineComponent({ setup: () => render }), { attachTo: document.body });
  return { wrapper, value };
}

describe("tabs", () => {
  it("is a tab list named by its label, with one tab stop on the chosen tab", () => {
    const { wrapper } = mountTabs("providers");
    const list = wrapper.get("[role=tablist]");
    expect(list.attributes("aria-label")).toBe("Settings");
    const tabs = wrapper.findAll("[role=tab]");
    expect(tabs.map((tab) => tab.attributes("aria-selected"))).toEqual(["false", "true", "false"]);
    expect(tabs.map((tab) => tab.attributes("tabindex"))).toEqual(["-1", "0", "-1"]);
    expect(tabs[1]!.text()).toBe("Providers3");
    wrapper.unmount();
  });

  it("shows the part of the chosen tab: its own slot, or the default one", async () => {
    const { wrapper, value } = mountTabs();
    const panel = wrapper.get("[role=tabpanel]");
    expect(panel.text()).toBe("General part");
    expect(panel.attributes("aria-labelledby")).toBe(
      wrapper.findAll("[role=tab]")[0]!.attributes("id"),
    );
    expect(wrapper.findAll("[role=tab]")[0]!.attributes("aria-controls")).toBe(
      panel.attributes("id"),
    );
    await wrapper.findAll("[role=tab]")[1]!.trigger("click");
    expect(value.value).toBe("providers");
    expect(wrapper.get("[role=tabpanel]").text()).toBe("Part of providers");
    wrapper.unmount();
  });

  it("moves and chooses with the arrow keys, skipping a tab that cannot be chosen", async () => {
    const { wrapper, value } = mountTabs();
    const tabs = wrapper.findAll("[role=tab]");
    await tabs[0]!.trigger("keydown", { key: "ArrowRight" });
    expect(value.value).toBe("providers");
    expect(document.activeElement).toBe(tabs[1]!.element);
    await tabs[1]!.trigger("keydown", { key: "ArrowDown" });
    expect(value.value).toBe("general");
    await tabs[0]!.trigger("keydown", { key: "End" });
    expect(value.value).toBe("providers");
    await tabs[1]!.trigger("keydown", { key: "Home" });
    expect(value.value).toBe("general");
    await tabs[2]!.trigger("click");
    expect(value.value).toBe("general");
    wrapper.unmount();
  });

  it("has no panel when it is given no part", () => {
    const wrapper = mount(RTabs<Part>, {
      props: { options: parts, label: "Settings", modelValue: "general", vertical: true },
    });
    expect(wrapper.find("[role=tabpanel]").exists()).toBe(false);
    expect(wrapper.classes()).toContain("tabs--vertical");
    expect(wrapper.get("[role=tablist]").attributes("aria-orientation")).toBe("vertical");
    expect(wrapper.findAll("[role=tab]")[0]!.attributes("aria-controls")).toBeUndefined();
  });
});

describe("autosize", () => {
  it("makes a text area as tall as its text, on typing and when the text is set", async () => {
    const text = ref("one");
    let height = 20;
    const wrapper = mount(
      defineComponent({
        setup() {
          const area = ref<HTMLTextAreaElement>();
          useAutosize(area, text);
          return () => h("textarea", { ref: area, value: text.value });
        },
      }),
      { attachTo: document.body },
    );
    const area = wrapper.element as HTMLTextAreaElement;
    Object.defineProperty(area, "scrollHeight", { get: () => height });
    await wrapper.trigger("input");
    expect(area.style.height).toBe("20px");
    height = 60;
    await wrapper.trigger("input");
    expect(area.style.height).toBe("60px");
    height = 20;
    text.value = "";
    await nextTick();
    await nextTick();
    expect(area.style.height).toBe("20px");
    wrapper.unmount();
  });
});

function mountTip(text = "Refresh", attrs: Record<string, string> = {}) {
  const value = ref<string | undefined>(text);
  function render() {
    return withDirectives(h("button", attrs, "R"), [[vTooltip, value.value]]);
  }
  const wrapper = mount(defineComponent({ setup: () => render }), { attachTo: document.body });
  return { wrapper, value };
}

function bubble(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".tooltip");
}

describe("tooltip", () => {
  it("shows after the pointer has rested, and goes when it leaves", async () => {
    vi.useFakeTimers();
    const { wrapper } = mountTip();
    await wrapper.trigger("pointerenter");
    expect(bubble()?.hidden ?? true).toBe(true);
    vi.advanceTimersByTime(600);
    expect(bubble()!.hidden).toBe(false);
    expect(bubble()!.textContent).toBe("Refresh");
    expect(bubble()!.getAttribute("role")).toBe("tooltip");
    expect(wrapper.attributes("aria-describedby")).toBe(bubble()!.id);
    await wrapper.trigger("pointerleave");
    expect(bubble()!.hidden).toBe(true);
    expect(wrapper.attributes("aria-describedby")).toBeUndefined();
    wrapper.unmount();
    vi.useRealTimers();
  });

  it("does not describe a control it only repeats the name of, and goes on a press or esc", async () => {
    vi.useFakeTimers();
    const { wrapper } = mountTip("Refresh", { "aria-label": "Refresh" });
    await wrapper.trigger("pointerenter");
    vi.advanceTimersByTime(600);
    expect(bubble()!.hidden).toBe(false);
    expect(wrapper.attributes("aria-describedby")).toBeUndefined();
    await wrapper.trigger("pointerdown");
    expect(bubble()!.hidden).toBe(true);
    // Right after one bubble, the next needs no rest.
    await wrapper.trigger("pointerenter");
    vi.advanceTimersByTime(1);
    expect(bubble()!.hidden).toBe(false);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(bubble()!.hidden).toBe(true);
    wrapper.unmount();
    vi.useRealTimers();
  });

  it("follows its value, shows nothing for an empty one, and leaves with its control", async () => {
    vi.useFakeTimers();
    const { wrapper, value } = mountTip("Copy");
    await wrapper.trigger("pointerenter");
    vi.advanceTimersByTime(600);
    value.value = "Copied";
    await nextTick();
    expect(bubble()!.textContent).toBe("Copied");
    value.value = undefined;
    await nextTick();
    expect(bubble()!.hidden).toBe(true);
    await wrapper.trigger("pointerenter");
    vi.advanceTimersByTime(600);
    expect(bubble()!.hidden).toBe(true);
    value.value = "Copy";
    await nextTick();
    await wrapper.trigger("pointerenter");
    vi.advanceTimersByTime(600);
    expect(bubble()!.hidden).toBe(false);
    wrapper.unmount();
    expect(bubble()!.hidden).toBe(true);
    vi.useRealTimers();
  });

  it("does not show for a finger", async () => {
    vi.useFakeTimers();
    const { wrapper } = mountTip();
    const event = new Event("pointerenter");
    Object.defineProperty(event, "pointerType", { value: "touch" });
    wrapper.element.dispatchEvent(event);
    vi.advanceTimersByTime(2000);
    expect(bubble()?.hidden ?? true).toBe(true);
    wrapper.unmount();
    vi.useRealTimers();
  });
});

function file(name: string, type: string): File {
  return new File(["x"], name, { type });
}
function drop(el: Element, files: File[]): Event {
  const event = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: { files, types: ["Files"] } });
  el.dispatchEvent(event);
  return event;
}
function hold(el: Element, type: string): void {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: { files: [], types: ["Files"] } });
  el.dispatchEvent(event);
}

describe("dropzone", () => {
  it("is a label around a file input that carries its name and limits", () => {
    const wrapper = mount(RDropzone, {
      props: { label: "Add images", accept: "image/*", multiple: true },
      slots: { default: "Drop here" },
    });
    expect(wrapper.element.tagName).toBe("LABEL");
    expect(wrapper.classes()).toEqual(["dropzone"]);
    const input = wrapper.get("input");
    expect(input.attributes("type")).toBe("file");
    expect(input.attributes("aria-label")).toBe("Add images");
    expect(input.attributes("accept")).toBe("image/*");
    expect(input.attributes("multiple")).toBeDefined();
    expect(wrapper.text()).toBe("Drop here");
  });

  it("says when files are held over it", async () => {
    const wrapper = mount(RDropzone, {
      props: { label: "Add" },
      slots: { default: ({ over }: { over: boolean }) => (over ? "over" : "idle") },
    });
    hold(wrapper.element, "dragenter");
    hold(wrapper.element, "dragenter");
    await nextTick();
    expect(wrapper.classes()).toContain("is-over");
    expect(wrapper.text()).toBe("over");
    hold(wrapper.element, "dragleave");
    await nextTick();
    expect(wrapper.classes()).toContain("is-over");
    hold(wrapper.element, "dragleave");
    await nextTick();
    expect(wrapper.classes()).not.toContain("is-over");
  });

  it("hands over the dropped files that match, and says which do not", () => {
    const wrapper = mount(RDropzone, {
      props: { label: "Add", accept: "image/*,.json", multiple: true },
    });
    const png = file("a.png", "image/png");
    const json = file("b.JSON", "");
    const text = file("c.txt", "text/plain");
    expect(drop(wrapper.element, [png, json, text]).defaultPrevented).toBe(true);
    expect(wrapper.emitted("files")).toEqual([[[png, json]]]);
    expect(wrapper.emitted("rejected")).toEqual([[[text]]]);
  });

  it("takes one file unless told multiple, and none while disabled", async () => {
    const wrapper = mount(RDropzone, { props: { label: "Add" } });
    const a = file("a.png", "image/png");
    const b = file("b.png", "image/png");
    drop(wrapper.element, [a, b]);
    expect(wrapper.emitted("files")).toEqual([[[a]]]);
    await wrapper.setProps({ disabled: true });
    drop(wrapper.element, [b]);
    expect(wrapper.emitted("files")).toHaveLength(1);
    expect(wrapper.classes()).toContain("is-disabled");
  });
});

describe("button", () => {
  it("is a .btn around its text, secondary unless told otherwise", () => {
    const wrapper = mount(RButton, { slots: { default: "Save" } });
    expect(wrapper.element.tagName).toBe("BUTTON");
    expect(wrapper.attributes("type")).toBe("button");
    expect(wrapper.classes()).toEqual(["btn"]);
    expect(wrapper.text()).toBe("Save");
    expect(wrapper.attributes("aria-label")).toBeUndefined();
  });

  it("maps variant, size and wide to classes, with the icon before the text", () => {
    const wrapper = mount(RButton, {
      props: { variant: "danger", size: "sm", wide: true, icon: "i-trash", type: "submit" },
      slots: { default: "Delete" },
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["btn", "btn--danger", "btn--sm", "btn--wide"]),
    );
    expect(wrapper.attributes("type")).toBe("submit");
    expect(wrapper.find(".i-trash").attributes("aria-hidden")).toBe("true");
    expect(wrapper.element.firstElementChild).toBe(wrapper.find(".i-trash").element);
  });

  it("without text is a square icon button named by its label", () => {
    const wrapper = mount(RButton, { props: { icon: "i-refresh", label: "Refresh" } });
    expect(wrapper.classes()).toEqual(["icon-btn"]);
    expect(wrapper.attributes("aria-label")).toBe("Refresh");
    // Its tooltip is the library's, not the browser's.
    expect(wrapper.attributes("title")).toBeUndefined();
    expect(wrapper.find(".i-refresh").attributes("aria-hidden")).toBe("true");
  });

  it("maps the variants of an icon alone to its classes", () => {
    const wrapper = mount(RButton, {
      props: { icon: "i-play", label: "Play", variant: "primary", size: "lg", round: true },
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["icon-btn", "icon-btn--primary", "icon-btn--lg", "icon-btn--round"]),
    );
    expect(
      mount(RButton, {
        props: { icon: "i-edit", label: "Rename", variant: "secondary" },
      }).classes(),
    ).toContain("icon-btn--filled");
  });

  it("is a toggle only when pressed is given", async () => {
    const wrapper = mount(RButton, { props: { icon: "i-shuffle", label: "Shuffle" } });
    expect(wrapper.attributes("aria-pressed")).toBeUndefined();
    await wrapper.setProps({ pressed: false });
    expect(wrapper.attributes("aria-pressed")).toBe("false");
    await wrapper.setProps({ pressed: true });
    expect(wrapper.attributes("aria-pressed")).toBe("true");
  });

  it("shows a spinner in place of the icon and cannot be pressed while loading", async () => {
    const wrapper = mount(RButton, {
      props: { icon: "i-save", loading: true },
      slots: { default: "Save" },
    });
    expect(wrapper.find(".spinner").exists()).toBe(true);
    expect(wrapper.find(".i-save").exists()).toBe(false);
    expect(wrapper.attributes("aria-busy")).toBe("true");
    expect(wrapper.attributes("disabled")).toBeDefined();
    await wrapper.setProps({ loading: false });
    expect(wrapper.find(".spinner").exists()).toBe(false);
    expect(wrapper.attributes("aria-busy")).toBeUndefined();
    expect(wrapper.attributes("disabled")).toBeUndefined();
  });
});

describe("scheme", () => {
  it("sets data-scheme on <html>, with transitions off for the moment of the change", async () => {
    const root = document.documentElement;
    const seen: Array<string | null> = [];
    const observer = new MutationObserver((records) => {
      seen.push(...records.map((record) => record.attributeName));
    });
    observer.observe(root, { attributes: true });

    const { mode, scheme, cycle } = useScheme({ storageKey: "test:scheme" });
    mode.value = "light";
    await nextTick();
    expect(scheme.value).toBe("light");
    expect(root.dataset.scheme).toBe("light");
    expect(localStorage.getItem("test:scheme")).toBe("light");

    cycle();
    await nextTick();
    expect(mode.value).toBe("dark");
    expect(root.dataset.scheme).toBe("dark");
    // Left behind, the attribute would switch every transition of the app off.
    expect(Object.hasOwn(root.dataset, "schemeSwitching")).toBe(false);

    await new Promise((resolve) => setTimeout(resolve, 0));
    observer.disconnect();
    expect(seen).toContain("data-scheme-switching");
    expect(seen).toContain("data-scheme");
  });

  it("returns an inline script that reads the same storage key", () => {
    expect(schemeScript({ storageKey: "app:scheme" })).toContain('"app:scheme"');
    expect(schemeScript()).toContain('"roku:scheme"');
  });
});

function mountHandle(props: Record<string, unknown> = {}) {
  const width = ref<number | null>(232);
  function render() {
    return h(RResizeHandle, {
      modelValue: width.value,
      "onUpdate:modelValue": (value: number | null) => (width.value = value),
      label: "Sidebar width",
      min: 180,
      max: 400,
      ...props,
    });
  }
  const host = mount(defineComponent({ setup: () => render }), { attachTo: document.body });
  return { wrapper: host.findComponent(RResizeHandle), width, unmount: () => host.unmount() };
}

function pointer(type: string, clientX: number): MouseEvent {
  return new MouseEvent(type, { clientX, button: 0, bubbles: true, cancelable: true });
}

describe("resize handle", () => {
  it("is a focusable separator that says its value and limits", () => {
    const { wrapper, unmount } = mountHandle();
    expect(wrapper.attributes()).toMatchObject({
      role: "separator",
      "aria-orientation": "vertical",
      "aria-label": "Sidebar width",
      "aria-valuenow": "232",
      "aria-valuemin": "180",
      "aria-valuemax": "400",
      tabindex: "0",
    });
    unmount();
  });

  it("follows the pointer while dragged, within its limits", async () => {
    const { wrapper, width, unmount } = mountHandle();
    wrapper.element.dispatchEvent(pointer("pointerdown", 232));
    wrapper.element.dispatchEvent(pointer("pointermove", 300));
    await nextTick();
    expect(width.value).toBe(300);
    expect(wrapper.classes()).toContain("is-active");
    wrapper.element.dispatchEvent(pointer("pointermove", 900));
    await nextTick();
    expect(width.value).toBe(400);
    wrapper.element.dispatchEvent(pointer("pointerup", 900));
    await nextTick();
    expect(wrapper.classes()).not.toContain("is-active");
    // Released: the pointer no longer moves it.
    wrapper.element.dispatchEvent(pointer("pointermove", 200));
    await nextTick();
    expect(width.value).toBe(400);
    unmount();
  });

  it("widens a pane on the far side when dragged towards the start", async () => {
    const { wrapper, width, unmount } = mountHandle({ side: "end" });
    wrapper.element.dispatchEvent(pointer("pointerdown", 600));
    wrapper.element.dispatchEvent(pointer("pointermove", 560));
    await nextTick();
    expect(width.value).toBe(272);
    unmount();
  });

  it("moves from the keyboard and returns to the starting width", async () => {
    const { wrapper, width, unmount } = mountHandle();
    await wrapper.trigger("keydown", { key: "ArrowRight" });
    expect(width.value).toBe(248);
    await wrapper.trigger("keydown", { key: "Home" });
    expect(width.value).toBe(180);
    await wrapper.trigger("keydown", { key: "ArrowLeft" });
    expect(width.value).toBe(180);
    await wrapper.trigger("keydown", { key: "End" });
    expect(width.value).toBe(400);
    await wrapper.trigger("keydown", { key: "Enter" });
    expect(width.value).toBe(232);
    await wrapper.trigger("keydown", { key: "End" });
    await wrapper.trigger("dblclick");
    expect(width.value).toBe(232);
    unmount();
  });

  it("remembers the width under its storage key", async () => {
    const first = mountHandle({ storageKey: "test:sidebar" });
    await first.wrapper.trigger("keydown", { key: "ArrowRight" });
    expect(localStorage.getItem("test:sidebar")).toBe("248");
    first.unmount();

    localStorage.setItem("test:sidebar", "9999");
    const second = mountHandle({ storageKey: "test:sidebar" });
    await nextTick();
    expect(second.width.value).toBe(400);
    second.unmount();
    localStorage.removeItem("test:sidebar");
  });

  it("takes a longer step with shift, and a limit that is asked for", async () => {
    let max = 300;
    const { wrapper, width, unmount } = mountHandle({ max: () => max });
    await wrapper.trigger("keydown", { key: "ArrowRight", shiftKey: true });
    expect(width.value).toBe(296);
    await wrapper.trigger("keydown", { key: "End" });
    expect(width.value).toBe(300);
    max = 350;
    await wrapper.trigger("keydown", { key: "End" });
    expect(width.value).toBe(350);
    unmount();
  });

  it("grows by the scale of a centred column, and lands on the default width near it", async () => {
    const { wrapper, width, unmount } = mountHandle({ scale: 2, defaultWidth: 300, snap: 24 });
    wrapper.element.dispatchEvent(pointer("pointerdown", 0));
    wrapper.element.dispatchEvent(pointer("pointermove", 10));
    await nextTick();
    expect(width.value).toBe(252);
    expect(wrapper.classes()).not.toContain("is-snapped");
    wrapper.element.dispatchEvent(pointer("pointermove", 25));
    await nextTick();
    expect(width.value).toBe(300);
    expect(wrapper.classes()).toContain("is-snapped");
    wrapper.element.dispatchEvent(pointer("pointermove", 60));
    await nextTick();
    expect(width.value).toBe(352);
    wrapper.element.dispatchEvent(pointer("pointerup", 60));
    // A key leaves the default by a step shorter than the pull.
    await wrapper.trigger("keydown", { key: "Enter" });
    expect(width.value).toBe(300);
    await wrapper.trigger("keydown", { key: "ArrowLeft" });
    expect(width.value).toBe(284);
    unmount();
  });

  it("says the width to keep once the edge is let go, not while it moves", async () => {
    const { wrapper, unmount } = mountHandle();
    wrapper.element.dispatchEvent(pointer("pointerdown", 232));
    expect(document.documentElement.classList.contains("is-resizing")).toBe(true);
    wrapper.element.dispatchEvent(pointer("pointermove", 260));
    wrapper.element.dispatchEvent(pointer("pointermove", 300));
    expect(wrapper.emitted("change")).toBeUndefined();
    wrapper.element.dispatchEvent(pointer("pointerup", 300));
    expect(wrapper.emitted("change")).toEqual([[300]]);
    expect(document.documentElement.classList.contains("is-resizing")).toBe(false);
    // A press that moves nothing keeps nothing.
    wrapper.element.dispatchEvent(pointer("pointerdown", 300));
    wrapper.element.dispatchEvent(pointer("pointerup", 300));
    expect(wrapper.emitted("change")).toHaveLength(1);
    unmount();
    expect(document.documentElement.classList.contains("is-resizing")).toBe(false);
  });

  it("measures a column that keeps the width of the styles, and gives it back", async () => {
    const column = document.createElement("div");
    column.getBoundingClientRect = () => new DOMRect(0, 0, 240, 0);
    const { wrapper, width, unmount } = mountHandle({
      modelValue: null,
      defaultWidth: null,
      column: () => column,
      storageKey: "test:pane",
    });
    await nextTick();
    expect(wrapper.attributes("aria-valuenow")).toBe("240");
    await wrapper.trigger("keydown", { key: "ArrowRight" });
    expect(width.value).toBe(256);
    expect(localStorage.getItem("test:pane")).toBe("256");
    await wrapper.trigger("dblclick");
    expect(width.value).toBeNull();
    expect(localStorage.getItem("test:pane")).toBeNull();
    unmount();
  });

  it("is out of the way of the keyboard and a screen reader as a mirror", () => {
    const { wrapper, unmount } = mountHandle({ mirror: true });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    for (const name of ["role", "tabindex", "aria-label", "aria-valuenow"]) {
      expect(wrapper.attributes(name), name).toBeUndefined();
    }
    unmount();
  });
});

/** A secret field whose v-model is kept by a host, as it is in an app. */
function mountSecret(props: Record<string, unknown> = {}) {
  const text = ref("");
  function render() {
    return h(RSecretField, {
      label: "API key",
      modelValue: text.value,
      "onUpdate:modelValue": (value: string) => (text.value = value),
      ...props,
    });
  }
  const wrapper = mount(defineComponent({ setup: () => render }));
  return { wrapper, text, input: wrapper.get("input") };
}

describe("secret field", () => {
  it("gives class and style to the box and every other attribute to the input", async () => {
    const onFocus = vi.fn();
    const { wrapper, input } = mountSecret({
      class: "w-72",
      style: "max-width: 20rem",
      id: "key",
      "aria-invalid": "true",
      "aria-describedby": "key-hint",
      onFocus,
    });
    expect(wrapper.attributes("style")).toContain("max-width");
    expect(wrapper.attributes("id")).toBeUndefined();
    expect(wrapper.attributes("aria-invalid")).toBeUndefined();
    expect(input.attributes("id")).toBe("key");
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(input.attributes("aria-describedby")).toBe("key-hint");
    expect(input.attributes("style")).toBeUndefined();
    expect(input.classes()).toContain("input");
    await input.trigger("focus");
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it("comes in three sizes", () => {
    expect(mountSecret({ size: "sm" }).input.classes()).toContain("input--sm");
    expect(mountSecret({ size: "lg" }).input.classes()).toContain("input--lg");
    expect(mountSecret().input.classes()).not.toContain("input--lg");
  });

  it("is a hidden field no password manager is asked to fill", () => {
    const { wrapper, input } = mountSecret({ class: "w-72", name: "key" });
    expect(wrapper.classes()).toEqual(["secret-field", "w-72"]);
    expect(input.attributes("type")).toBe("password");
    expect(input.attributes("aria-label")).toBe("API key");
    expect(input.attributes("autocomplete")).toBe("off");
    expect(input.attributes("data-1p-ignore")).toBeDefined();
    expect(input.attributes("name")).toBe("key");
    expect(input.attributes("placeholder")).toBeUndefined();
    expect(wrapper.find("button").exists()).toBe(false);
  });

  it("says a secret is kept without holding it", () => {
    const { input } = mountSecret({ stored: true });
    expect((input.element as HTMLInputElement).value).toBe("");
    expect(input.attributes("placeholder")).toMatch(/^•+$/);
    expect(
      mountSecret({ stored: true, placeholder: "…a1b2" }).input.attributes("placeholder"),
    ).toBe("…a1b2");
  });

  it("shows what is being typed on request, and hides the next one again", async () => {
    const { wrapper, input, text } = mountSecret({ revealLabel: "Show the key" });
    expect(wrapper.find("button").exists()).toBe(false);
    await input.setValue("sk-123");
    expect(text.value).toBe("sk-123");
    const reveal = wrapper.get("button");
    expect(reveal.attributes("aria-label")).toBe("Show the key");
    expect(reveal.attributes("aria-pressed")).toBe("false");
    await reveal.trigger("click");
    expect(input.attributes("type")).toBe("text");
    expect(wrapper.get("button").attributes("aria-pressed")).toBe("true");
    text.value = "";
    await nextTick();
    await input.setValue("sk-456");
    expect(input.attributes("type")).toBe("password");
  });

  it("offers to remove the kept secret only while nothing is typed", async () => {
    const { wrapper, input } = mountSecret({
      stored: true,
      clearLabel: "Remove the key",
      revealLabel: "Show the key",
    });
    const child = wrapper.getComponent(RSecretField);
    const clear = wrapper.get("button");
    expect(clear.attributes("aria-label")).toBe("Remove the key");
    await clear.trigger("click");
    expect(child.emitted("clear")).toHaveLength(1);
    await input.setValue("sk-123");
    expect(wrapper.get("button").attributes("aria-label")).toBe("Show the key");
    expect(mountSecret({ clearLabel: "Remove the key" }).wrapper.find("button").exists()).toBe(
      false,
    );
  });
});
