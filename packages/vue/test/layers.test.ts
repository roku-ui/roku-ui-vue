import type { VNode } from "vue";
import type { MenuItem, SelectOption } from "../src";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, reactive, ref } from "vue";
import {
  RCombobox,
  RConfirmHost,
  RDialog,
  RMenuHost,
  RMultiSelect,
  RPopover,
  RSelect,
  RToastHost,
  useConfirm,
  useMenu,
  useToast,
} from "../src";

type Sort = "recent" | "title" | "plays";

const sorts: SelectOption<Sort>[] = [
  { value: "recent", label: "Recently added" },
  { value: "title", label: "Title", disabled: true },
  { value: "plays", label: "Play count", note: "high to low" },
];

const mounted: Array<{ unmount: () => void }> = [];

function track<T extends { unmount: () => void }>(wrapper: T): T {
  mounted.push(wrapper);
  return wrapper;
}

function query<T extends HTMLElement = HTMLElement>(selector: string): T | null {
  return document.body.querySelector<T>(selector);
}

function queryAll(selector: string): HTMLElement[] {
  return [...document.body.querySelectorAll<HTMLElement>(selector)];
}

function key(target: Element, name: string): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

function mountSelect(modelValue: Sort | null = "recent", attrs: Record<string, unknown> = {}) {
  return track(
    mount(RSelect<Sort>, {
      attachTo: document.body,
      props: { options: sorts, label: "Sort by", modelValue },
      attrs,
    }),
  );
}

/** The button of a select of this size. */
function sized(size: "sm" | "md" | "lg") {
  return track(
    mount(RSelect<Sort>, {
      props: { options: sorts, label: "Sort by", modelValue: "recent", size },
    }),
  ).get("button");
}

/** What an app puts on a form control: a box size, and what a label, a form and a test address. */
function controlAttrs(onClick: () => void): Record<string, unknown> {
  return {
    class: "w-72",
    style: "max-width: 20rem",
    id: "sort",
    name: "sort",
    "aria-invalid": "true",
    "aria-describedby": "sort-hint",
    "data-test": "sort",
    onClick,
  };
}

/** The box got `class` and `style` and nothing else; the control got the rest. */
function expectSplit(box: Element, control: HTMLElement): void {
  expect(box.classList.contains("w-72")).toBe(true);
  expect(box.getAttribute("style")).toContain("max-width");
  for (const name of ["id", "name", "aria-invalid", "aria-describedby", "data-test"]) {
    expect(box.hasAttribute(name), name).toBe(false);
  }
  expect(control.classList.contains("w-72")).toBe(false);
  expect(control.hasAttribute("style")).toBe(false);
  expect(control.id).toBe("sort");
  expect(control.getAttribute("name")).toBe("sort");
  expect(control.getAttribute("aria-invalid")).toBe("true");
  expect(control.getAttribute("aria-describedby")).toBe("sort-hint");
  expect(control.dataset.test).toBe("sort");
}

const models = [
  "claude-opus",
  { value: "claude-sonnet", note: "fast" },
  { value: "gpt-old", disabled: true },
  "gemini-pro",
];

/** A combobox whose v-model is kept by a host, as it is in an app. */
function mountCombobox(initial = "", props: Record<string, unknown> = {}) {
  const text = ref(initial);
  function render(): VNode {
    return h(RCombobox, {
      options: models,
      label: "Model",
      modelValue: text.value,
      "onUpdate:modelValue": (value: string) => (text.value = value),
      ...props,
    });
  }
  const wrapper = track(
    mount(defineComponent({ setup: () => render }), { attachTo: document.body }),
  );
  return { wrapper, text, input: wrapper.get("input") };
}

function optionTexts(): string[] {
  return queryAll("[role=option] .menu__label").map((option) => option.textContent ?? "");
}

/** A multi-select whose v-model is kept by a host, as it is in an app. */
function mountMultiSelect(initial: Sort[] = [], props: Record<string, unknown> = {}) {
  const value = ref<Sort[]>(initial);
  function render(): VNode {
    return h(RMultiSelect<Sort>, {
      options: sorts,
      label: "Sort by",
      placeholder: "Any order",
      modelValue: value.value,
      "onUpdate:modelValue": (next: Sort[]) => (value.value = next),
      ...props,
    });
  }
  const wrapper = track(
    mount(defineComponent({ setup: () => render }), { attachTo: document.body }),
  );
  return { wrapper, value, trigger: wrapper.get("button") };
}

function nameField(): VNode[] {
  return [h("input", { class: "input", id: "name" })];
}

function footerButtons(): VNode[] {
  return [h("button", { id: "cancel" }, "Cancel"), h("button", { id: "create" }, "Create")];
}

function mountDialog(props: Record<string, unknown> = {}, body: () => VNode[] = nameField) {
  const open = ref(false);
  const closed = vi.fn();
  function render(): VNode[] {
    return [
      h("button", { id: "opener", onClick: () => (open.value = true) }, "Open"),
      h(
        RDialog,
        {
          open: open.value,
          "onUpdate:open": (value: boolean) => (open.value = value),
          title: "New playlist",
          closeLabel: "Close",
          onClose: closed,
          ...props,
        },
        { default: body, footer: footerButtons },
      ),
    ];
  }
  track(mount(defineComponent({ setup: () => render }), { attachTo: document.body }));
  return { open, closed };
}

async function openFromButton(): Promise<void> {
  const opener = query<HTMLButtonElement>("#opener")!;
  opener.focus();
  opener.click();
  await flushPromises();
}

function mountConfirmHost(): void {
  track(
    mount(RConfirmHost, {
      attachTo: document.body,
      props: { confirmLabel: "Confirm", cancelLabel: "Cancel" },
    }),
  );
}

function menuItems(run: Record<string, () => void> = {}): MenuItem[] {
  return [
    { id: "play", label: "Play next", shortcut: "Q", onSelect: run.play },
    {
      id: "add",
      label: "Add to playlist",
      submenu: async () => [{ id: "evening", label: "Evening rotation", onSelect: run.evening }],
    },
    { id: "share", label: "Share", disabled: true, onSelect: run.share },
    { id: "d1", divider: true },
    { id: "delete", label: "Delete", danger: true, onSelect: run.delete },
  ];
}

function mountMenuHost(): void {
  track(mount(RMenuHost, { attachTo: document.body, props: { emptyLabel: "Nothing here" } }));
}

async function openMenu(list: MenuItem[]): Promise<void> {
  useMenu().open({ x: 10, y: 10, items: list });
  await flushPromises();
}

/** A menu three levels deep, all of it there from the start. */
function nested(run: (id: string) => void = () => {}): MenuItem[] {
  return [
    {
      id: "move",
      label: "Move to",
      submenu: [
        {
          id: "archive",
          label: "Archive",
          submenu: ["2024", "2023"].map((id) => ({ id, label: id, onSelect: () => run(id) })),
        },
        { id: "inbox", label: "Inbox" },
      ],
    },
    { id: "copy", label: "Copy" },
    { id: "delete", label: "Delete" },
  ];
}

function item(label: string): HTMLElement {
  return queryAll("[role=menuitem]").find((entry) => entry.textContent!.trim() === label)!;
}

/** Move the mouse to a place on an item. */
function point(label: string, clientX: number, clientY: number): void {
  item(label).dispatchEvent(
    new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX, clientY }),
  );
}

function menuLabels(menu: Element): string[] {
  return [...menu.querySelectorAll(".menu__label")].map((label) => label.textContent!.trim());
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = "";
  // These keep their state in the module: leave none of it for the next test.
  useMenu().close();
  useConfirm().cancel();
  for (const toast of useToast().toasts.value) {
    useToast().dismiss(toast.id);
  }
  vi.useRealTimers();
});

describe("combobox", () => {
  it("is a text field with the combobox role and no list until it is used", () => {
    const { input } = mountCombobox("claude-opus");
    expect(input.attributes("role")).toBe("combobox");
    expect(input.attributes("aria-label")).toBe("Model");
    expect(input.attributes("aria-expanded")).toBe("false");
    expect((input.element as HTMLInputElement).value).toBe("claude-opus");
    expect(query("[role=listbox]")).toBeNull();
  });

  it("opens on click with every option, the current one marked", async () => {
    const { wrapper, input } = mountCombobox("claude-sonnet");
    await input.trigger("click");
    const list = query("[role=listbox]")!;
    expect(wrapper.element.contains(list)).toBe(false);
    expect(input.attributes("aria-controls")).toBe(list.id);
    expect(optionTexts()).toEqual(["claude-opus", "claude-sonnet", "gpt-old", "gemini-pro"]);
    expect(queryAll("[role=option]").map((option) => option.getAttribute("aria-selected"))).toEqual(
      ["false", "true", "false", "false"],
    );
    expect(query(".menu__note")!.textContent).toBe("fast");
  });

  it("narrows the list to what was typed, and keeps text that matches nothing", async () => {
    const { input, text } = mountCombobox();
    await input.setValue("CLAUDE");
    expect(optionTexts()).toEqual(["claude-opus", "claude-sonnet"]);
    await input.setValue("my-own-model");
    expect(query("[role=listbox]")).toBeNull();
    expect(input.attributes("aria-expanded")).toBe("false");
    expect(text.value).toBe("my-own-model");
  });

  it("shows the options as given when it is told not to filter", async () => {
    const { input } = mountCombobox("", { filter: false });
    await input.setValue("claude");
    expect(optionTexts()).toHaveLength(4);
  });

  it("takes the highlighted option on enter, skipping disabled ones", async () => {
    const { input, text } = mountCombobox("claude-sonnet");
    await input.trigger("keydown", { key: "ArrowDown" });
    // It starts from the value the field holds.
    expect(queryAll("[role=option]")[1]!.classList.contains("is-active")).toBe(true);
    await input.trigger("keydown", { key: "ArrowDown" });
    expect(queryAll("[role=option]")[3]!.classList.contains("is-active")).toBe(true);
    expect(input.attributes("aria-activedescendant")).toBe(queryAll("[role=option]")[3]!.id);
    const enter = key(input.element, "Enter");
    await nextTick();
    expect(enter.defaultPrevented).toBe(true);
    expect(text.value).toBe("gemini-pro");
    expect(query("[role=listbox]")).toBeNull();
  });

  it("leaves enter to the form while nothing is highlighted", async () => {
    const { input, text } = mountCombobox();
    await input.setValue("claude");
    expect(query("[role=listbox]")).not.toBeNull();
    const enter = key(input.element, "Enter");
    await nextTick();
    expect(enter.defaultPrevented).toBe(false);
    expect(text.value).toBe("claude");
    expect(query("[role=listbox]")).toBeNull();
  });

  it("chooses on click and ignores a disabled option", async () => {
    const { input, text } = mountCombobox();
    await input.trigger("click");
    queryAll("[role=option]")[2]!.click();
    await nextTick();
    expect(text.value).toBe("");
    queryAll("[role=option]")[0]!.click();
    await nextTick();
    expect(text.value).toBe("claude-opus");
    expect(query("[role=listbox]")).toBeNull();
  });

  it("closes on esc without choosing, and only then lets esc through", async () => {
    const { input, text } = mountCombobox("claude-opus");
    await input.trigger("keydown", { key: "ArrowDown" });
    await input.trigger("keydown", { key: "ArrowDown" });
    expect(key(input.element, "Escape").defaultPrevented).toBe(true);
    await nextTick();
    expect(query("[role=listbox]")).toBeNull();
    expect(text.value).toBe("claude-opus");
    expect(key(input.element, "Escape").defaultPrevented).toBe(false);
  });

  it("does not take the keys of an input method", async () => {
    const { input, text } = mountCombobox();
    await input.trigger("click");
    await input.trigger("compositionstart");
    await input.trigger("keydown", { key: "ArrowDown" });
    expect(queryAll("[role=option].is-active")).toHaveLength(0);
    expect(key(input.element, "Enter").defaultPrevented).toBe(false);
    expect(text.value).toBe("");
  });

  it("splits the attributes like the other fields, and shows an invalid value", async () => {
    const onClick = vi.fn();
    const { wrapper, input } = mountCombobox("", controlAttrs(onClick));
    expectSplit(wrapper.get(".combobox").element, input.element as HTMLElement);
    expect(input.classes()).toContain("input");
    await input.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(input.attributes("aria-expanded")).toBe("true");
  });

  it("comes in three sizes", () => {
    expect(mountCombobox("", { size: "sm" }).input.classes()).toContain("input--sm");
    expect(mountCombobox("", { size: "lg" }).input.classes()).toContain("input--lg");
    expect(mountCombobox().input.classes()).not.toContain("input--lg");
  });
});

describe("combobox, while its list changes", () => {
  it("offers every option again on an arrow key after text that matched nothing", async () => {
    const { input } = mountCombobox();
    await input.setValue("my-own-model");
    expect(query("[role=listbox]")).toBeNull();
    await input.trigger("keydown", { key: "ArrowDown" });
    expect(optionTexts()).toHaveLength(4);
    expect(queryAll("[role=option]")[0]!.classList.contains("is-active")).toBe(true);
  });

  it("names no option once the highlighted one is gone", async () => {
    const options = ref(["a", "b", "c"]);
    const wrapper = track(
      mount(
        defineComponent(
          () => () =>
            h(RCombobox, { options: options.value, label: "Model", filter: false, modelValue: "" }),
        ),
        { attachTo: document.body },
      ),
    );
    const input = wrapper.get("input");
    await input.trigger("keydown", { key: "ArrowUp" });
    expect(input.attributes("aria-activedescendant")).toBe(queryAll("[role=option]")[2]!.id);
    options.value = ["a"];
    await nextTick();
    await nextTick();
    expect(input.attributes("aria-activedescendant")).toBeUndefined();
  });
});

describe("multi-select", () => {
  it("gives class and style to the box and every other attribute to the button", async () => {
    const onClick = vi.fn();
    const { wrapper, trigger } = mountMultiSelect([], controlAttrs(onClick));
    const box = wrapper.get(".anchor");
    expectSplit(box.element, trigger.element as HTMLElement);
    expect(box.classes()).toContain("anchor");
    expect(trigger.classes()).toContain("select-trigger");
    expect(trigger.attributes("aria-label")).toBe("Sort by");
    await trigger.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(query("[role=listbox]")).not.toBeNull();
  });

  it("comes in three sizes", () => {
    expect(mountMultiSelect([], { size: "sm" }).trigger.classes()).toContain("select-trigger--sm");
    expect(mountMultiSelect([], { size: "lg" }).trigger.classes()).toContain("select-trigger--lg");
    expect(mountMultiSelect().trigger.classes()).not.toContain("select-trigger--lg");
  });

  it("says what is chosen on the button", async () => {
    const { trigger, value } = mountMultiSelect();
    expect(trigger.text()).toBe("Any order");
    expect(trigger.classes()).not.toContain("is-set");
    value.value = ["plays"];
    await nextTick();
    expect(trigger.text()).toBe("Play count");
    expect(trigger.classes()).toContain("is-set");
    value.value = ["recent", "plays"];
    await nextTick();
    expect(trigger.text()).toBe("Recently added +1");
  });

  it("says it in the words of the app when given a summary", () => {
    const { trigger } = mountMultiSelect(["recent", "plays"], {
      summary: (chosen: unknown[]) => `${chosen.length} orders`,
    });
    expect(trigger.text()).toBe("2 orders");
  });

  it("opens a multi-selectable list in the body and stays open while choosing", async () => {
    const { wrapper, trigger, value } = mountMultiSelect(["plays"]);
    await trigger.trigger("click");
    const list = query("[role=listbox]")!;
    expect(wrapper.element.contains(list)).toBe(false);
    expect(list.getAttribute("aria-multiselectable")).toBe("true");
    expect(queryAll("[role=option]").map((option) => option.getAttribute("aria-selected"))).toEqual(
      ["false", "false", "true"],
    );
    queryAll("[role=option]")[0]!.click();
    await nextTick();
    // In the order of the options, not the order they were pressed in.
    expect(value.value).toEqual(["recent", "plays"]);
    expect(query("[role=listbox]")).not.toBeNull();
    queryAll("[role=option]")[2]!.click();
    await nextTick();
    expect(value.value).toEqual(["recent"]);
    // A disabled option does nothing.
    queryAll("[role=option]")[1]!.click();
    await nextTick();
    expect(value.value).toEqual(["recent"]);
  });

  it("turns options on and off with the keyboard, the focus staying on the button", async () => {
    const { trigger, value } = mountMultiSelect();
    await trigger.trigger("keydown", { key: "ArrowDown" });
    expect(queryAll("[role=option]")[0]!.classList.contains("is-active")).toBe(true);
    expect(trigger.attributes("aria-activedescendant")).toBe(queryAll("[role=option]")[0]!.id);
    await trigger.trigger("keydown", { key: "Enter" });
    await trigger.trigger("keydown", { key: "ArrowDown" });
    // The disabled option is skipped.
    expect(queryAll("[role=option]")[2]!.classList.contains("is-active")).toBe(true);
    expect(key(trigger.element, " ").defaultPrevented).toBe(true);
    await nextTick();
    expect(value.value).toEqual(["recent", "plays"]);
    await trigger.trigger("keydown", { key: "Enter" });
    expect(value.value).toEqual(["recent"]);
    expect(query("[role=listbox]")).not.toBeNull();
  });

  it("turns every option that can be chosen on, then off, with ctrl+a", async () => {
    const { trigger, value } = mountMultiSelect(["recent"]);
    await trigger.trigger("click");
    await trigger.trigger("keydown", { key: "a", ctrlKey: true });
    expect(value.value).toEqual(["recent", "plays"]);
    await trigger.trigger("keydown", { key: "a", ctrlKey: true });
    expect(value.value).toEqual([]);
  });

  it("closes on esc and on a press outside", async () => {
    const { trigger } = mountMultiSelect();
    await trigger.trigger("click");
    expect(key(trigger.element, "Escape").defaultPrevented).toBe(true);
    await nextTick();
    expect(query("[role=listbox]")).toBeNull();
    await trigger.trigger("click");
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await nextTick();
    expect(query("[role=listbox]")).toBeNull();
  });

  it("has no field or action unless given their words", async () => {
    const { trigger } = mountMultiSelect(["recent"]);
    await trigger.trigger("click");
    expect(query(".multi-select input")).toBeNull();
    expect(query(".multi-select__foot")).toBeNull();
  });

  it("narrows the list from a field that takes the focus and the keys", async () => {
    const { trigger, value } = mountMultiSelect([], {
      searchLabel: "Search orders",
      emptyLabel: "No order matches",
    });
    await trigger.trigger("click");
    await nextTick();
    const field = query<HTMLInputElement>(".multi-select input")!;
    expect(document.activeElement).toBe(field);
    expect(field.getAttribute("aria-label")).toBe("Search orders");
    expect(field.getAttribute("aria-controls")).toBe(query("[role=listbox]")!.id);

    field.value = "PLAY";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(queryAll("[role=option]").map((option) => option.textContent?.trim())).toEqual([
      "Play counthigh to low",
    ]);
    expect(field.getAttribute("aria-activedescendant")).toBe(queryAll("[role=option]")[0]!.id);
    key(field, "Enter");
    await nextTick();
    expect(value.value).toEqual(["plays"]);

    field.value = "zzz";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(queryAll("[role=option]")).toHaveLength(0);
    expect(query(".multi-select__empty")!.textContent?.trim()).toBe("No order matches");

    // Esc empties the field first, then closes and gives the focus back.
    key(field, "Escape");
    await nextTick();
    expect(field.value).toBe("");
    expect(query("[role=listbox]")).not.toBeNull();
    key(field, "Escape");
    await nextTick();
    expect(query("[role=listbox]")).toBeNull();
    expect(document.activeElement).toBe(trigger.element);
  });

  it("keeps chosen values whose options are not here", async () => {
    const { trigger, value } = mountMultiSelect(["plays", "recent"], {
      options: sorts.slice(0, 2),
    });
    await trigger.trigger("click");
    queryAll("[role=option]")[0]!.click();
    await nextTick();
    expect(value.value).toEqual(["plays"]);
    queryAll("[role=option]")[0]!.click();
    await nextTick();
    expect(value.value).toEqual(["recent", "plays"]);
  });

  it("takes the focus when it opens, where a press does not give it to a button", async () => {
    const { trigger } = mountMultiSelect();
    await trigger.trigger("click");
    expect(document.activeElement).toBe(trigger.element);
  });

  it("follows options that are added in place", async () => {
    const options = reactive<SelectOption<Sort>[]>([]);
    const { trigger } = mountMultiSelect(["plays"], { options });
    await trigger.trigger("click");
    options.push(sorts[0]!, sorts[2]!);
    await nextTick();
    await nextTick();
    expect(trigger.attributes("aria-activedescendant")).toBe(queryAll("[role=option]")[1]!.id);
  });

  it("closes when it is disabled while open", async () => {
    const wrapper = track(
      mount(RMultiSelect<Sort>, {
        attachTo: document.body,
        props: { options: sorts, label: "Sort by", modelValue: [] },
      }),
    );
    await wrapper.get("button").trigger("click");
    expect(query("[role=listbox]")).not.toBeNull();
    await wrapper.setProps({ disabled: true });
    await nextTick();
    expect(query("[role=listbox]")).toBeNull();
  });

  it("offers to choose nothing again while something is chosen", async () => {
    const { trigger, value } = mountMultiSelect(["recent", "plays"], { clearLabel: "Clear" });
    await trigger.trigger("click");
    const clear = query<HTMLButtonElement>(".multi-select__foot button")!;
    expect(clear.textContent?.trim()).toBe("Clear");
    clear.click();
    await nextTick();
    expect(value.value).toEqual([]);
    expect(query(".multi-select__foot")).toBeNull();
    expect(query("[role=listbox]")).not.toBeNull();
  });
});

describe("select", () => {
  it("says what an option means under its label", async () => {
    const options = [
      { value: 1, label: "Organic", description: "Streets follow the ground" },
      { value: 2, label: "Grid" },
    ];
    const wrapper = mount(RSelect<number>, {
      attachTo: document.body,
      props: { options, label: "Layout", modelValue: 1 },
    });
    await wrapper.find("button").trigger("click");
    expect(
      [...document.querySelectorAll(".menu__description")].map((line) => line.textContent),
    ).toEqual(["Streets follow the ground"]);
    document.querySelectorAll<HTMLElement>("[role=option]")[1]!.click();
    expect(wrapper.emitted("update:modelValue")).toEqual([[2]]);
    wrapper.unmount();
  });

  it("gives class and style to the box and every other attribute to the button", async () => {
    const onClick = vi.fn();
    const wrapper = mountSelect("recent", controlAttrs(onClick));
    const trigger = wrapper.get("button");
    expectSplit(wrapper.element, trigger.element as HTMLElement);
    expect(wrapper.classes()).toContain("anchor");
    expect(trigger.classes()).toContain("select-trigger");
    expect(trigger.attributes("aria-label")).toBe("Sort by");
    await trigger.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(query("[role=listbox]")).not.toBeNull();
  });

  it("comes in three sizes", () => {
    expect(sized("sm").classes()).toContain("select-trigger--sm");
    expect(sized("lg").classes()).toContain("select-trigger--lg");
    expect(sized("md").classes()).not.toContain("select-trigger--lg");
  });

  it("shows the label of the current value on a combobox button", () => {
    const wrapper = mountSelect("plays");
    const trigger = wrapper.get("button");
    expect(trigger.attributes("role")).toBe("combobox");
    expect(trigger.attributes("aria-label")).toBe("Sort by");
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(trigger.text()).toBe("Play count");
    expect(query("[role=listbox]")).toBeNull();
  });

  it("shows the placeholder when nothing is chosen", () => {
    const wrapper = track(
      mount(RSelect<Sort>, {
        props: { options: sorts, label: "Sort by", modelValue: null, placeholder: "Any order" },
      }),
    );
    expect(wrapper.get("button").text()).toBe("Any order");
  });

  it("opens a list in the body, with the chosen option marked", async () => {
    const wrapper = mountSelect("plays");
    await wrapper.get("button").trigger("click");
    const list = query("[role=listbox]")!;
    expect(wrapper.element.contains(list)).toBe(false);
    expect(wrapper.get("button").attributes("aria-controls")).toBe(list.id);
    const options = queryAll("[role=option]");
    expect(options.map((option) => option.getAttribute("aria-selected"))).toEqual([
      "false",
      "false",
      "true",
    ]);
    expect(options[2]!.classList.contains("is-active")).toBe(true);
    expect(options[1]!.getAttribute("aria-disabled")).toBe("true");
  });

  it("chooses with the keyboard, skipping disabled options", async () => {
    const wrapper = mountSelect("recent");
    const trigger = wrapper.get("button");
    await trigger.trigger("keydown", { key: "ArrowDown" });
    expect(query("[role=listbox]")).not.toBeNull();
    await trigger.trigger("keydown", { key: "ArrowDown" });
    expect(queryAll("[role=option]")[2]!.classList.contains("is-active")).toBe(true);
    await trigger.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")).toEqual([["plays"]]);
    expect(query("[role=listbox]")).toBeNull();
  });

  it("chooses on click and ignores a disabled option", async () => {
    const wrapper = mountSelect("recent");
    await wrapper.get("button").trigger("click");
    queryAll("[role=option]")[1]!.click();
    await nextTick();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    queryAll("[role=option]")[2]!.click();
    await nextTick();
    expect(wrapper.emitted("update:modelValue")).toEqual([["plays"]]);
  });

  it("closes on esc without choosing", async () => {
    const wrapper = mountSelect("recent");
    const trigger = wrapper.get("button");
    await trigger.trigger("click");
    await trigger.trigger("keydown", { key: "ArrowDown" });
    await trigger.trigger("keydown", { key: "Escape" });
    expect(query("[role=listbox]")).toBeNull();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("narrows the list from a field that takes the focus and the keys", async () => {
    const options: SelectOption[] = [
      { value: "usd", label: "US dollar", keywords: ["USD"] },
      { value: "eur", label: "Euro", keywords: ["EUR"] },
      { value: "jpy", label: "Yen", keywords: ["JPY"], group: "Asia" },
    ];
    const wrapper = track(
      mount(RSelect, {
        attachTo: document.body,
        props: {
          options,
          label: "Currency",
          modelValue: "eur",
          searchLabel: "Search currencies",
          emptyLabel: "No match",
        },
      }),
    );
    const trigger = wrapper.get("button");
    await trigger.trigger("click");
    await nextTick();
    const field = query<HTMLInputElement>(".select-list input")!;
    expect(document.activeElement).toBe(field);
    expect(field.getAttribute("aria-label")).toBe("Search currencies");
    expect(field.getAttribute("aria-activedescendant")).toBe(queryAll("[role=option]")[1]!.id);

    async function type(text: string): Promise<void> {
      field.value = text;
      field.dispatchEvent(new Event("input", { bubbles: true }));
      await nextTick();
    }
    await type("zzz");
    expect(query(".select-list__empty")!.textContent?.trim()).toBe("No match");
    expect(field.hasAttribute("aria-activedescendant")).toBe(false);
    key(field, "Enter");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    await type("asia");
    expect(optionTexts()).toEqual(["Yen"]);
    await type("us d");
    expect(optionTexts()).toEqual(["US dollar"]);
    // Space is typed, not a choice.
    expect(key(field, " ").defaultPrevented).toBe(false);

    // Esc empties the field first, back on the chosen option.
    key(field, "Escape");
    await nextTick();
    expect(field.value).toBe("");
    expect(field.getAttribute("aria-activedescendant")).toBe(queryAll("[role=option]")[1]!.id);

    await type("jpy");
    key(field, "Enter");
    await nextTick();
    expect(wrapper.emitted("update:modelValue")).toEqual([["jpy"]]);
    expect(query("[role=listbox]")).toBeNull();
    expect(document.activeElement).toBe(trigger.element);
  });

  it("has no filter field unless given its words", async () => {
    const wrapper = mountSelect("recent");
    await wrapper.get("button").trigger("click");
    expect(query(".select-list input")).toBeNull();
    expect(document.body.querySelectorAll("[role=option]")).toHaveLength(3);
  });
});

const grouped: SelectOption[] = [
  { value: "auto", label: "Automatic" },
  { value: "opus", label: "Opus", group: "Anthropic" },
  { value: "haiku", label: "Haiku", group: "Anthropic" },
  { value: "small", label: "small", group: "Local" },
];

describe("option groups", () => {
  it("puts one heading over each run of options naming the same group", async () => {
    const wrapper = track(
      mount(RSelect, {
        attachTo: document.body,
        props: { options: grouped, label: "Model", modelValue: "auto" },
      }),
    );
    await wrapper.get("button").trigger("click");
    const headings = queryAll(".menu__group");
    expect(headings.map((heading) => heading.textContent!.trim())).toEqual(["Anthropic", "Local"]);
    expect(headings.every((heading) => heading.getAttribute("role") === "presentation")).toBe(true);
    const options = queryAll("[role=option]");
    expect(options.map((option) => option.getAttribute("aria-describedby"))).toEqual([
      null,
      headings[0]!.id,
      headings[0]!.id,
      headings[1]!.id,
    ]);
    expect(headings[0]!.nextElementSibling).toBe(options[1]);
  });

  it("moves over the headings with the keyboard", async () => {
    const wrapper = track(
      mount(RSelect, {
        attachTo: document.body,
        props: { options: grouped, label: "Model", modelValue: "auto" },
      }),
    );
    const trigger = wrapper.get("button");
    await trigger.trigger("keydown", { key: "ArrowDown" });
    await trigger.trigger("keydown", { key: "ArrowDown" });
    expect(trigger.attributes("aria-activedescendant")).toBe(queryAll("[role=option]")[1]!.id);
    await trigger.trigger("keydown", { key: "End" });
    await trigger.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")).toEqual([["small"]]);
  });

  it("finds a group by its name in a combobox, heading and all", async () => {
    const { input } = mountCombobox("", {
      options: grouped.map(({ value, group }) => ({ value, group })),
    });
    await input.setValue("anthro");
    expect(optionTexts()).toEqual(["opus", "haiku"]);
    expect(queryAll(".menu__group").map((heading) => heading.textContent!.trim())).toEqual([
      "Anthropic",
    ]);
  });

  it("says what an option of a multi-select means under its label", async () => {
    const options = [
      { value: "a", label: "Organic", description: "Streets follow the ground" },
      { value: "b", label: "Grid" },
    ];
    const wrapper = track(
      mount(RMultiSelect, {
        attachTo: document.body,
        props: { options, label: "Layout", modelValue: [] },
      }),
    );
    await wrapper.get("button").trigger("click");
    expect(queryAll(".menu__description").map((line) => line.textContent)).toEqual([
      "Streets follow the ground",
    ]);
  });

  it("finds a group by its name in a multi-select", async () => {
    const wrapper = track(
      mount(RMultiSelect, {
        attachTo: document.body,
        props: { options: grouped, label: "Models", modelValue: [], searchLabel: "Filter" },
      }),
    );
    await wrapper.get("button").trigger("click");
    expect(queryAll(".menu__group")).toHaveLength(2);
    const field = query<HTMLInputElement>(".multi-select input")!;
    field.value = "local";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(
      queryAll("[role=option]").map((option) => option.querySelector(".menu__label")!.textContent),
    ).toEqual(["small"]);
    expect(queryAll(".menu__group").map((heading) => heading.textContent!.trim())).toEqual([
      "Local",
    ]);
  });
});

describe("the font of a list", () => {
  it("is the font of the control it belongs to", async () => {
    // The box is given a font; the field inherits it, the list in the body cannot.
    const { input } = mountCombobox("", { style: "font-family: Berkeley Mono" });
    await input.trigger("click");
    expect(query("[role=listbox]")!.style.getPropertyValue("--menu-font")).toContain(
      "Berkeley Mono",
    );
  });
});

describe("the font of a list opened by typing", () => {
  it("is the font of the field", async () => {
    const { input } = mountCombobox("", { style: "font-family: monospace" });
    input.element.style.fontFamily = "monospace";
    await input.setValue("claude");
    expect(query("[role=listbox]")!.style.getPropertyValue("--menu-font")).toBe("monospace");
  });
});

describe("dialog", () => {
  it("sits at an edge of the window when given a placement", async () => {
    mountDialog({ placement: "right" });
    await openFromButton();
    expect(query(".dialog")!.classList.contains("dialog--right")).toBe(true);
    expect(query(".overlay-backdrop")!.classList.contains("overlay-backdrop--right")).toBe(true);
  });

  it("is a modal named by its title", async () => {
    mountDialog();
    await openFromButton();
    const dialog = query(".dialog")!;
    expect(dialog.getAttribute("role")).toBe("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(query(`[id="${dialog.getAttribute("aria-labelledby")}"]`)!.textContent!.trim()).toBe(
      "New playlist",
    );
    expect(query("[aria-label=Close]")).not.toBeNull();
  });

  it("moves focus to the first field of the body, and back when it closes", async () => {
    const { open, closed } = mountDialog();
    await openFromButton();
    expect(document.activeElement).toBe(query("#name"));
    expect(key(query(".dialog")!, "Escape").defaultPrevented).toBe(true);
    await flushPromises();
    expect(open.value).toBe(false);
    expect(closed).toHaveBeenCalledTimes(1);
    expect(query(".dialog")).toBeNull();
    expect(document.activeElement).toBe(query("#opener"));
  });

  it("starts on the element marked data-autofocus", async () => {
    mountDialog({}, () => [
      h("input", { id: "first" }),
      h("input", { id: "second", "data-autofocus": "" }),
    ]);
    await openFromButton();
    expect(document.activeElement).toBe(query("#second"));
  });

  it("starts in the footer when the body has nothing to focus", async () => {
    mountDialog({}, () => [h("p", "Nothing to fill in.")]);
    await openFromButton();
    expect(document.activeElement).toBe(query("#cancel"));
  });

  it("keeps tab inside", async () => {
    mountDialog();
    await openFromButton();
    const last = query<HTMLButtonElement>("#create")!;
    last.focus();
    expect(key(last, "Tab").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(query("[aria-label=Close]"));
  });

  it("closes on a press on the scrim, not on the box", async () => {
    const { open } = mountDialog();
    await openFromButton();
    query(".dialog")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await flushPromises();
    expect(open.value).toBe(true);
    query(".overlay-backdrop")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await flushPromises();
    expect(open.value).toBe(false);
  });

  it("stays open when not dismissible", async () => {
    const { open } = mountDialog({ dismissible: false });
    await openFromButton();
    key(query(".dialog")!, "Escape");
    query(".overlay-backdrop")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await flushPromises();
    expect(open.value).toBe(true);
  });
});

describe("a dialog with a header of its own", () => {
  it("puts it between the title and the close button, and still starts in the body", async () => {
    const wrapper = track(
      mount(RDialog, {
        attachTo: document.body,
        props: { open: false, title: "Store", closeLabel: "Close" },
        slots: { header: '<button id="tab">Servers</button>', default: '<input id="name">' },
      }),
    );
    await wrapper.setProps({ open: true });
    await flushPromises();
    const header = query(".dialog__header")!;
    expect([...header.children].map((child) => child.className)).toEqual([
      "dialog__title",
      "dialog__tools",
      "icon-btn",
    ]);
    expect(query(".dialog__tools #tab")).not.toBeNull();
    expect(document.activeElement).toBe(query("#name"));
  });

  it("has none without the slot", async () => {
    mountDialog();
    await openFromButton();
    expect(query(".dialog__tools")).toBeNull();
  });
});

describe("popover", () => {
  it("opens against its trigger and closes on esc and on a press outside", async () => {
    track(
      mount(RPopover, {
        attachTo: document.body,
        slots: {
          trigger: ({ toggle, attrs }: { toggle: () => void; attrs: Record<string, unknown> }) =>
            h("button", { id: "filters", ...attrs, onClick: toggle }, "Filters"),
          default: ({ close }: { close: () => void }) =>
            h("button", { id: "apply", onClick: close }, "Apply"),
        },
      }),
    );
    const trigger = query<HTMLButtonElement>("#filters")!;
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    trigger.focus();
    trigger.click();
    await flushPromises();
    const box = query(".popover")!;
    expect(box.closest(".anchor")).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(box.id);
    expect(document.activeElement).toBe(query("#apply"));

    key(box, "Escape");
    await flushPromises();
    expect(query(".popover")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    trigger.click();
    await flushPromises();
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await flushPromises();
    expect(query(".popover")).toBeNull();

    trigger.click();
    await flushPromises();
    query<HTMLButtonElement>("#apply")!.click();
    await flushPromises();
    expect(query(".popover")).toBeNull();
  });
});

describe("a select in a popover", () => {
  it("leaves the popover open while an option is pressed", async () => {
    const value = ref<Sort>("recent");
    const open = ref(true);
    track(
      mount(
        defineComponent(
          () => () =>
            h(
              RPopover,
              { open: open.value, "onUpdate:open": (next: boolean) => (open.value = next) },
              {
                trigger: () => h("button", "Filters"),
                default: () =>
                  h(RSelect<Sort>, {
                    options: sorts,
                    label: "Sort by",
                    modelValue: value.value,
                    "onUpdate:modelValue": (next: Sort | null) => (value.value = next!),
                  }),
              },
            ),
        ),
        { attachTo: document.body },
      ),
    );
    await flushPromises();
    query("[role=combobox]")!.click();
    await flushPromises();
    const option = queryAll("[role=option]")[2]!;
    option.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await flushPromises();
    expect(open.value).toBe(true);
    option.click();
    await flushPromises();
    expect(value.value).toBe("plays");
    expect(query("[role=listbox]")).toBeNull();
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await flushPromises();
    expect(open.value).toBe(false);
  });
});

describe("confirm", () => {
  it("resolves true when confirmed", async () => {
    mountConfirmHost();
    const answer = useConfirm().confirm({ title: "Publish it?", message: "Everyone can see it." });
    await flushPromises();
    const dialog = query(".dialog")!;
    expect(dialog.getAttribute("role")).toBe("alertdialog");
    expect(dialog.textContent).toContain("Publish it?");
    expect(dialog.textContent).toContain("Everyone can see it.");
    const [cancel, confirm] = queryAll(".dialog__footer button");
    expect(cancel!.textContent!.trim()).toBe("Cancel");
    expect(confirm!.textContent!.trim()).toBe("Confirm");
    expect(confirm!.classList.contains("btn--primary")).toBe(true);
    expect(document.activeElement).toBe(confirm);
    confirm!.click();
    await expect(answer).resolves.toBe(true);
  });

  it("starts a destructive question on cancel, with the danger tone", async () => {
    mountConfirmHost();
    const answer = useConfirm().confirm({
      title: "Delete it?",
      confirmLabel: "Delete",
      danger: true,
    });
    await flushPromises();
    const [cancel, confirm] = queryAll(".dialog__footer button");
    expect(confirm!.textContent!.trim()).toBe("Delete");
    expect(confirm!.classList.contains("btn--danger")).toBe(true);
    expect(document.activeElement).toBe(cancel);
    cancel!.click();
    await expect(answer).resolves.toBe(false);
  });

  it("resolves false on esc", async () => {
    mountConfirmHost();
    const answer = useConfirm().confirm({ title: "Delete it?" });
    await flushPromises();
    key(query(".dialog")!, "Escape");
    await expect(answer).resolves.toBe(false);
  });

  it("answers a pending question with no when another is asked", async () => {
    const { confirm, cancel, active } = useConfirm();
    const first = confirm({ title: "First?" });
    const second = confirm({ title: "Second?" });
    await expect(first).resolves.toBe(false);
    expect(active.value?.title).toBe("Second?");
    cancel();
    await expect(second).resolves.toBe(false);
    expect(active.value).toBeNull();
  });
});

describe("toast", () => {
  it("shows a message and removes it after its duration", () => {
    vi.useFakeTimers();
    const { show, toasts } = useToast();
    show("Saved");
    expect(toasts.value.map((toast) => toast.message)).toEqual(["Saved"]);
    vi.advanceTimersByTime(1799);
    expect(toasts.value).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toasts.value).toHaveLength(0);
  });

  it("keeps a toast with an action longer", () => {
    vi.useFakeTimers();
    const { show, toasts } = useToast();
    show({ message: "Deleted", action: { label: "Undo", onSelect: () => {} } });
    vi.advanceTimersByTime(5999);
    expect(toasts.value).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toasts.value).toHaveLength(0);
  });

  it("replaces a toast with the same key and shows at most three", () => {
    vi.useFakeTimers();
    const { show, toasts } = useToast();
    const first = show({ message: "Volume 40%", key: "volume" });
    const second = show({ message: "Volume 60%", key: "volume" });
    expect(second).toBe(first);
    expect(toasts.value.map((toast) => toast.message)).toEqual(["Volume 60%"]);
    show("One");
    show("Two");
    show("Three");
    expect(toasts.value.map((toast) => toast.message)).toEqual(["One", "Two", "Three"]);
  });

  it("renders in a live region; the action runs and dismisses", async () => {
    const undo = vi.fn();
    track(mount(RToastHost, { attachTo: document.body }));
    useToast().show({
      message: "Deleted",
      tone: "danger",
      icon: "i-trash",
      action: { label: "Undo", onSelect: undo },
    });
    await nextTick();
    const host = query(".toast-host")!;
    expect(host.getAttribute("role")).toBe("status");
    const toast = query(".toast")!;
    expect(toast.classList.contains("toast--danger")).toBe(true);
    expect(query(".toast__message")!.textContent).toBe("Deleted");
    query<HTMLButtonElement>(".toast__action")!.click();
    await nextTick();
    expect(undo).toHaveBeenCalledTimes(1);
    expect(query(".toast")).toBeNull();
  });
});

describe("menu", () => {
  it("renders the items of a request, and nothing without one", async () => {
    mountMenuHost();
    expect(query("[role=menu]")).toBeNull();
    await openMenu(menuItems());
    const menu = query("[role=menu]")!;
    expect(menuLabels(menu)).toEqual(["Play next", "Add to playlist", "Share", "Delete"]);
    expect(menu.querySelectorAll("[role=separator]")).toHaveLength(1);
    const entries = [...menu.querySelectorAll<HTMLElement>("[role=menuitem]")];
    expect(
      entries[2]!.getAttribute("aria-disabled") ?? String(entries[2]!.hasAttribute("disabled")),
    ).toBe("true");
    expect(entries[3]!.classList.contains("menu__item--danger")).toBe(true);
    expect(entries[1]!.getAttribute("aria-haspopup")).toBe("menu");
  });

  it("runs an item on click and closes", async () => {
    const play = vi.fn();
    mountMenuHost();
    await openMenu(menuItems({ play }));
    query<HTMLElement>("[role=menuitem]")!.click();
    await flushPromises();
    expect(play).toHaveBeenCalledTimes(1);
    expect(query("[role=menu]")).toBeNull();
    expect(useMenu().request.value).toBeNull();
  });

  it("does not run a disabled item", async () => {
    const share = vi.fn();
    mountMenuHost();
    await openMenu(menuItems({ share }));
    queryAll("[role=menuitem]")[2]!.click();
    await flushPromises();
    expect(share).not.toHaveBeenCalled();
    expect(query("[role=menu]")).not.toBeNull();
  });

  it("works from the keyboard, into a submenu that loads", async () => {
    const evening = vi.fn();
    mountMenuHost();
    await openMenu(menuItems({ evening }));
    key(document.body, "ArrowDown");
    key(document.body, "ArrowDown");
    key(document.body, "ArrowRight");
    await flushPromises();
    const menus = queryAll("[role=menu]");
    expect(menus).toHaveLength(2);
    expect(menuLabels(menus[1]!)).toEqual(["Evening rotation"]);
    key(document.body, "Enter");
    await flushPromises();
    expect(evening).toHaveBeenCalledTimes(1);
    expect(query("[role=menu]")).toBeNull();
  });

  it("goes into submenus of submenus and back, one level at a time", async () => {
    const run = vi.fn();
    mountMenuHost();
    await openMenu(nested(run));
    key(document.body, "ArrowDown");
    key(document.body, "Enter");
    await flushPromises();
    key(document.body, "ArrowRight");
    await flushPromises();
    const menus = queryAll("[role=menu]");
    expect(menus.map((menu) => menuLabels(menu))).toEqual([
      ["Move to", "Copy", "Delete"],
      ["Archive", "Inbox"],
      ["2024", "2023"],
    ]);
    // The level the keys are on has the focus and names its item.
    expect(document.activeElement).toBe(menus[2]);
    expect(query(`#${menus[2]!.getAttribute("aria-activedescendant")}`)!.textContent).toContain(
      "2024",
    );
    expect(menus[0]!.hasAttribute("aria-activedescendant")).toBe(false);

    key(document.body, "ArrowLeft");
    await flushPromises();
    expect(document.activeElement).toBe(menus[1]);
    key(document.body, "Escape");
    await flushPromises();
    expect(document.activeElement).toBe(menus[0]);
    expect(queryAll("[role=menu]")).toHaveLength(2);
    key(document.body, "ArrowRight");
    await flushPromises();
    key(document.body, "ArrowRight");
    await flushPromises();
    key(document.body, "ArrowDown");
    key(document.body, "Enter");
    await flushPromises();
    expect(run).toHaveBeenCalledExactlyOnceWith("2023");
    expect(query("[role=menu]")).toBeNull();
  });

  it("opens a submenu on a press, for a finger that cannot hover", async () => {
    mountMenuHost();
    await openMenu(nested());
    item("Move to").click();
    await flushPromises();
    item("Archive").click();
    await flushPromises();
    expect(queryAll("[role=menu]")).toHaveLength(3);

    const tap = () =>
      item("Move to").dispatchEvent(
        new PointerEvent("click", { bubbles: true, pointerType: "touch" }),
      );
    tap();
    await flushPromises();
    expect(queryAll("[role=menu]")).toHaveLength(1);
    tap();
    await flushPromises();
    expect(queryAll("[role=menu]")).toHaveLength(2);
  });

  it("asks a loader once, and not again into a highlight that went elsewhere", async () => {
    let answer: ((items: MenuItem[]) => void) | undefined;
    const submenu = vi.fn(() => new Promise<MenuItem[]>((resolve) => (answer = resolve)));
    mountMenuHost();
    await openMenu([
      { id: "add", label: "Add", submenu },
      { id: "copy", label: "Copy" },
    ]);
    key(document.body, "ArrowDown");
    key(document.body, "ArrowRight");
    await flushPromises();
    expect(submenu).toHaveBeenCalledTimes(1);
    expect(queryAll("[role=menu]")[1]!.getAttribute("aria-busy")).toBe("true");
    key(document.body, "ArrowDown");
    answer!([{ id: "evening", label: "Evening" }]);
    await flushPromises();
    expect(queryAll("[role=menu]")).toHaveLength(1);
    expect(item("Copy").classList.contains("is-active")).toBe(true);
  });

  it("keeps a submenu while the pointer crosses other items on its way there", async () => {
    vi.useFakeTimers();
    try {
      mountMenuHost();
      await openMenu(nested());
      point("Move to", 100, 20);
      await nextTick();
      const submenu = queryAll("[role=menu]")[1]!;
      submenu.getBoundingClientRect = () =>
        ({ left: 200, right: 400, top: 10, bottom: 210 }) as DOMRect;

      // Down and to the right, over the two items below.
      point("Copy", 130, 50);
      point("Delete", 160, 80);
      await nextTick();
      expect(queryAll("[role=menu]")).toHaveLength(2);
      vi.advanceTimersByTime(150);
      point("Delete", 190, 90);
      vi.advanceTimersByTime(150);
      point("Inbox", 210, 95);
      vi.advanceTimersByTime(1000);
      await nextTick();
      expect(queryAll("[role=menu]")).toHaveLength(2);
      expect(item("Inbox").classList.contains("is-active")).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("moves to the item under the pointer once it rests there or turns elsewhere", async () => {
    vi.useFakeTimers();
    try {
      mountMenuHost();
      await openMenu(nested());
      const aim = async () => {
        point("Move to", 100, 20);
        await nextTick();
        const submenu = queryAll("[role=menu]")[1]!;
        submenu.getBoundingClientRect = () =>
          ({ left: 200, right: 400, top: 10, bottom: 210 }) as DOMRect;
        point("Copy", 130, 50);
        await nextTick();
        expect(queryAll("[role=menu]")).toHaveLength(2);
      };
      await aim();
      vi.advanceTimersByTime(250);
      await nextTick();
      expect(queryAll("[role=menu]")).toHaveLength(1);
      expect(item("Copy").classList.contains("is-active")).toBe(true);

      await aim();
      point("Delete", 101, 80);
      await nextTick();
      expect(queryAll("[role=menu]")).toHaveLength(1);
      expect(item("Delete").classList.contains("is-active")).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("closes on esc and on a press outside", async () => {
    mountMenuHost();
    await openMenu(menuItems());
    key(document.body, "Escape");
    await flushPromises();
    expect(query("[role=menu]")).toBeNull();

    await openMenu(menuItems());
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await flushPromises();
    expect(query("[role=menu]")).toBeNull();
  });

  it("goes away with its host, and does not come back with the next one", async () => {
    const host = mount(RMenuHost, { attachTo: document.body });
    await openMenu(menuItems());
    expect(query("[role=menu]")).not.toBeNull();
    host.unmount();
    mountMenuHost();
    await flushPromises();
    expect(query("[role=menu]")).toBeNull();
  });

  it("opens at the pointer from a contextmenu event, stopping the browser menu", async () => {
    mountMenuHost();
    const event = new MouseEvent("contextmenu", { clientX: 40, clientY: 50, cancelable: true });
    useMenu().openFromEvent(event, menuItems());
    await flushPromises();
    expect(event.defaultPrevented).toBe(true);
    expect(useMenu().request.value).toMatchObject({ x: 40, y: 50 });
  });
});
