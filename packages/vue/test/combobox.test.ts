import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { RCombobox } from "../src";

const people = [
  { value: "1", label: "Ana", fans: 10, group: "Recent" },
  { value: "2", label: "Ben", fans: 20, group: "Recent" },
  { value: "3", label: "Ana", fans: 30, group: "Recent" },
];

let wrapper: any;

function show(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  wrapper = mount(RCombobox as any, {
    attachTo: document.body,
    props: {
      label: "Person",
      options: people,
      filter: false,
      modelValue: "",
      "onUpdate:modelValue": (modelValue: string) => wrapper.setProps({ modelValue }),
      ...props,
    },
    slots,
  });
  return wrapper.find("input");
}

const options = (): HTMLElement[] => [
  ...document.body.querySelectorAll<HTMLElement>("[role=option]"),
];
const list = (): Element | null => document.body.querySelector("[role=listbox]");
const active = (): number => options().findIndex((option) => option.matches(".is-active"));
const selected = (): number[] =>
  options().flatMap((option, index) =>
    option.getAttribute("aria-selected") === "true" ? [index] : [],
  );

afterEach(() => {
  wrapper.unmount();
  document.body.innerHTML = "";
});

describe("RCombobox", () => {
  it("shows the label, fills it in, and hands over the whole option", async () => {
    const input = show();
    await input.trigger("click");
    expect(options().map((option) => option.textContent)).toEqual(["Ana", "Ben", "Ana"]);
    options()[2]!.click();
    await nextTick();
    expect(input.element.value).toBe("Ana");
    expect(wrapper.emitted("select")).toEqual([[people[2]]]);
    expect(list()).toBeNull();
    // Of two with the same name, the one that was chosen.
    await input.trigger("click");
    expect(selected()).toEqual([2]);
  });

  it("marks none of two options with the typed name", async () => {
    const input = show({ modelValue: "Ana" });
    await input.trigger("click");
    expect(selected()).toEqual([]);
    await wrapper.setProps({ modelValue: "Ben" });
    expect(selected()).toEqual([1]);
  });

  it("hands over a plain string as an option", async () => {
    const input = show({ options: ["a", "b"] });
    await input.trigger("keydown", { key: "ArrowDown" });
    await input.trigger("keydown", { key: "Enter" });
    expect(input.element.value).toBe("a");
    expect(wrapper.emitted("select")).toEqual([[{ value: "a" }]]);
  });

  it("filters by the label", async () => {
    const input = show({ filter: true });
    await input.setValue("be");
    expect(options().map((option) => option.textContent)).toEqual(["Ben"]);
  });

  it("keeps what was typed when choosing does something else", async () => {
    const input = show({ keepText: true });
    await input.setValue("Ben");
    expect(selected()).toEqual([]);
    options()[1]!.click();
    await nextTick();
    expect(input.element.value).toBe("Ben");
    expect(wrapper.emitted("update:modelValue")).toEqual([["Ben"]]);
    expect(wrapper.emitted("select")).toEqual([[people[1]]]);
  });

  it("draws an option as the app says, and which one is highlighted", async () => {
    const input = show(
      {},
      {
        option: ({ option, active: on }: any) => `${option.label} ${option.fans}${on ? " on" : ""}`,
      },
    );
    await input.trigger("keydown", { key: "ArrowDown" });
    expect(options().map((option) => option.textContent)).toEqual([
      "Ana 10 on",
      "Ben 20",
      "Ana 30",
    ]);
  });

  it("highlights nothing by itself, so Enter keeps the text and closes", async () => {
    const input = show();
    await input.setValue("b");
    expect(active()).toBe(-1);
    const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    input.element.dispatchEvent(event);
    await nextTick();
    expect(event.defaultPrevented).toBe(false);
    expect(list()).toBeNull();
    expect(wrapper.emitted("select")).toBeUndefined();
  });

  describe("autoHighlight", () => {
    it("takes the first option that can be chosen with Enter", async () => {
      const input = show({
        autoHighlight: true,
        options: [{ ...people[0], disabled: true }, people[1]],
      });
      await input.trigger("click");
      expect(active()).toBe(1);
      await input.trigger("keydown", { key: "Enter" });
      expect(wrapper.emitted("select")).toEqual([[people[1]]]);
    });

    it("goes back to the first when the answer to another text arrives", async () => {
      const input = show({ autoHighlight: true });
      await input.setValue("a");
      expect(active()).toBe(0);
      // Not the one that was first before, which is still among them.
      await wrapper.setProps({ options: [people[1], people[0]] });
      expect(active()).toBe(0);
      await input.trigger("keydown", { key: "Enter" });
      expect(wrapper.emitted("select")).toEqual([[people[1]]]);
    });

    it("stays where the arrow keys put it until something is typed", async () => {
      const input = show({ autoHighlight: true });
      await input.trigger("click");
      await input.trigger("keydown", { key: "ArrowDown" });
      expect(active()).toBe(1);
      await wrapper.setProps({ options: [people[2], people[0], people[1]] });
      expect(active()).toBe(2);
      await wrapper.setProps({ options: [people[2], people[0]] });
      expect(active()).toBe(0);
    });

    it("offers no option of the text before while others are on their way", async () => {
      const input = show({ autoHighlight: true });
      await input.setValue("a");
      await wrapper.setProps({ loading: true });
      expect(active()).toBe(-1);
      await input.trigger("keydown", { key: "Enter" });
      expect(wrapper.emitted("select")).toBeUndefined();
      expect(list()).not.toBeNull();
      await wrapper.setProps({ loading: false, options: [people[2]] });
      expect(active()).toBe(0);
    });
  });

  it("opens at the focus when asked to, but not when the window comes back", async () => {
    const input = show({ openOnFocus: true });
    input.element.focus();
    await nextTick();
    expect(options()).toHaveLength(3);
    expect(wrapper.emitted("open")).toHaveLength(1);
    // The window goes: the field is still the active element.
    input.element.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await nextTick();
    expect(list()).toBeNull();
    input.element.dispatchEvent(new FocusEvent("focus"));
    await nextTick();
    expect(list()).toBeNull();
    // The field was left and entered again.
    input.element.blur();
    input.element.focus();
    await nextTick();
    expect(options()).toHaveLength(3);
  });

  it("takes the focus when it is mounted, and opens only with openOnFocus", async () => {
    const input = show({ autofocus: true });
    await nextTick();
    expect(document.activeElement).toBe(input.element);
    expect(list()).toBeNull();
    wrapper.unmount();
    show({ autofocus: true, openOnFocus: true });
    await nextTick();
    expect(options()).toHaveLength(3);
  });

  it("says a message for as long as it is set, once the loading is over", async () => {
    const input = show({ options: [], message: "Failed", emptyLabel: "None", loading: true });
    await input.trigger("click");
    expect(list()!.querySelector(".spinner")).not.toBeNull();
    await wrapper.setProps({ loading: false });
    expect(list()!.textContent).toBe("Failed");
    await wrapper.setProps({ message: undefined });
    expect(list()).toBeNull();
  });

  it("has an icon in place of the arrow", () => {
    const warn = vi.spyOn(console, "warn");
    show({ icon: "i-jannchie-search" });
    expect(wrapper.find(".combobox__icon > .i-jannchie-search").exists()).toBe(true);
    expect(wrapper.find(".combobox__chevron").exists()).toBe(false);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
