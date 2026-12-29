import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, ref } from "vue";
import {
  hotkeyLabel,
  RAvatar,
  RCalendar,
  RClamp,
  RCombobox,
  RConfirmHost,
  RDatePicker,
  RDialog,
  REditable,
  RHoverCard,
  RMenuHost,
  RMultiSelect,
  RSegmented,
  RSelect,
  RTable,
  RTagField,
  RTime,
  RToastHost,
  useConfirm,
  useMenu,
  useScrollSpy,
  useToast,
  useUnsavedGuard,
} from "../src";
import { timeAgo } from "../src/utils/dates";

const mounted: Array<{ unmount: () => void }> = [];

function show(component: any, options: Record<string, unknown> = {}): any {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

const query = <T extends HTMLElement = HTMLElement>(selector: string): T | null =>
  document.body.querySelector<T>(selector);

function press(target: Element | Document, key: string): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

function point(target: Element, type: string, pointerType = "mouse"): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: type !== "pointerenter" && type !== "pointerleave",
      pointerType,
    }),
  );
}

function card() {
  return show(RHoverCard, { slots: { default: '<a href="#">Ana</a>', card: "Since 2024" } });
}

function editable(props = {}) {
  const wrapper: any = show(REditable, {
    props: {
      label: "Title",
      modelValue: "Old",
      "onUpdate:modelValue": (modelValue: string) => wrapper.setProps({ modelValue }),
      ...props,
    },
  });
  return wrapper;
}

function unload() {
  const event = new Event("beforeunload", { cancelable: true });
  globalThis.dispatchEvent(event);
  return event.defaultPrevented;
}

const host = () => show(RConfirmHost, { props: { confirmLabel: "OK", cancelLabel: "Cancel" } });

const buttons = () => [...document.querySelectorAll<HTMLButtonElement>(".dialog__footer button")];

afterEach(() => {
  useMenu().close();
  for (const toast of useToast().toasts.value) {
    useToast().dismiss(toast.id);
  }
  for (const wrapper of mounted.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("timeago", () => {
  const now = new Date(2026, 2, 12, 9, 0).getTime();
  const at = (date: Date, options = {}) =>
    timeAgo(date, now, { days: 7, locale: "en", ...options });

  it("goes from now to minutes, hours and days, both ways", () => {
    expect(at(new Date(now - 20_000))).toBe("now");
    expect(at(new Date(now - 50_000))).toBe("1 minute ago");
    expect(at(new Date(now - 5 * 60_000))).toBe("5 minutes ago");
    expect(at(new Date(now + 3 * 3_600_000))).toBe("in 3 hours");
    expect(at(new Date(now + 86_399_000))).toBe("tomorrow");
    expect(at(new Date(now - 5 * 60_000), { locale: "zh-CN" })).toBe("5分钟前");
  });

  it("counts days by the calendar, and writes the date further off", () => {
    expect(at(new Date(2026, 2, 11, 8, 0))).toBe("yesterday");
    expect(at(new Date(2026, 2, 10, 23, 0))).toBe("2 days ago");
    expect(at(new Date(2026, 2, 5, 8, 0))).toBe("Mar 5");
    expect(at(new Date(2024, 2, 5))).toBe("Mar 5, 2024");
  });
});

describe("rtime", () => {
  it("moves on by itself, and leaves no timer behind", async () => {
    vi.useFakeTimers({ now: new Date(2026, 2, 12, 9, 0) });
    const wrapper = show(RTime, { props: { value: Date.now(), locale: "en" } });
    await nextTick();
    expect(wrapper.text()).toBe("now");
    expect(wrapper.attributes("datetime")).toBe(new Date().toISOString());
    vi.advanceTimersByTime(3 * 60_000);
    await nextTick();
    expect(wrapper.text()).toBe("3 minutes ago");
    mounted.pop();
    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("shows nothing for what is not a date", () => {
    const wrapper = show(RTime, { props: { value: "soon" } });
    expect(wrapper.text()).toBe("");
    expect(wrapper.attributes("datetime")).toBeUndefined();
  });
});

describe("ravatar", () => {
  it("falls back to the letter when the picture fails, and tries a new one", async () => {
    const wrapper = show(RAvatar, { props: { label: "ana", src: "/a.png" } });
    expect(wrapper.attributes("aria-label")).toBe("ana");
    await wrapper.find("img").trigger("error");
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.text()).toBe("a");
    await wrapper.setProps({ src: "/b.png" });
    expect(wrapper.find("img").attributes("src")).toBe("/b.png");
  });
});

describe("rhovercard", () => {
  beforeEach(() => void vi.useFakeTimers());

  it("shows after a rest, and stays while the pointer goes into it", async () => {
    const wrapper = card();
    point(wrapper.element, "pointerenter");
    vi.advanceTimersByTime(399);
    await nextTick();
    expect(query(".hover-card")).toBeNull();
    vi.advanceTimersByTime(1);
    await nextTick();
    expect(query(".hover-card")!.textContent).toBe("Since 2024");
    point(wrapper.element, "pointerleave");
    point(query(".hover-card")!, "pointerenter");
    vi.advanceTimersByTime(1000);
    await nextTick();
    expect(query(".hover-card")).not.toBeNull();
    press(document, "Escape");
    await nextTick();
    expect(wrapper.emitted("update:open")!.at(-1)).toEqual([false]);
  });

  it("does not show for a finger", async () => {
    const wrapper = card();
    point(wrapper.element, "pointerenter", "touch");
    vi.advanceTimersByTime(1000);
    await nextTick();
    expect(query(".hover-card")).toBeNull();
  });
});

describe("reditable", () => {
  it("keeps the text on enter and gives the focus back", async () => {
    const wrapper = editable();
    await wrapper.find("button").trigger("click");
    await nextTick();
    expect(document.activeElement).toBe(wrapper.find("input").element);
    await wrapper.find("input").setValue("  New ");
    expect(wrapper.props("modelValue")).toBe("Old");
    await wrapper.find("input").trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(wrapper.emitted("update:modelValue")).toEqual([["New"]]);
    expect(document.activeElement).toBe(wrapper.find("button").element);
  });

  it("puts the old text back on esc, and when it is emptied", async () => {
    const wrapper = editable();
    await wrapper.find("button").trigger("click");
    await wrapper.find("input").setValue("New");
    await wrapper.find("input").trigger("keydown", { key: "Escape" });
    await nextTick();
    await wrapper.find("button").trigger("click");
    await wrapper.find("input").setValue("");
    await wrapper.find("input").trigger("blur");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("cancel")).toHaveLength(2);
    await wrapper.setProps({ clearable: true });
    await wrapper.find("button").trigger("click");
    await wrapper.find("input").setValue("");
    await wrapper.find("input").trigger("blur");
    expect(wrapper.emitted("update:modelValue")).toEqual([[""]]);
  });

  it("leaves the enter of an input method alone", async () => {
    const wrapper = editable();
    await wrapper.find("button").trigger("click");
    await wrapper.find("input").trigger("keydown", { key: "Enter", isComposing: true });
    expect(wrapper.find("input").exists()).toBe(true);
  });
});

describe("rclamp", () => {
  it("has its button only when something is cut", async () => {
    const tall = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(100);
    const wrapper = show(RClamp, {
      props: { moreLabel: "More", lessLabel: "Less" },
      slots: { default: "Text" },
    });
    await nextTick();
    expect(wrapper.find("button").text()).toBe("More");
    await wrapper.find("button").trigger("click");
    expect(wrapper.find("button").text()).toBe("Less");
    expect(wrapper.find(".clamp__text").classes()).toContain("is-open");
    tall.mockReturnValue(0);
    const short = show(RClamp, { props: { moreLabel: "More" }, slots: { default: "Text" } });
    await nextTick();
    expect(short.find("button").exists()).toBe(false);
    tall.mockRestore();
  });
});

describe("hotkeylabel", () => {
  it("writes keys as usehotkey takes them", () => {
    expect(hotkeyLabel("mod+k")).toBe("Ctrl+K");
    expect(hotkeyLabel("shift+alt+up")).toBe("Alt+Shift+↑");
    expect(hotkeyLabel("g i")).toBe("G I");
    expect(hotkeyLabel("?")).toBe("?");
    expect(hotkeyLabel("mod++")).toBe("Ctrl++");
  });
});

describe("useunsavedguard", () => {
  it("asks only while there is something to lose", async () => {
    const dirty = ref(false);
    const scope = effectScope();
    const { leave } = scope.run(() => useUnsavedGuard(dirty, { title: "Leave?" }))!;
    expect(unload()).toBe(false);
    await expect(leave()).resolves.toBe(true);
    dirty.value = true;
    expect(unload()).toBe(true);
    const answer = leave();
    expect(useConfirm().active.value).toMatchObject({ title: "Leave?", danger: true });
    useConfirm().cancel();
    await expect(answer).resolves.toBe(false);
    scope.stop();
    expect(unload()).toBe(false);
  });
});

describe("usescrollspy", () => {
  it("says the last heading past the line", async () => {
    document.body.innerHTML = '<h2 id="a"></h2><h2 id="b"></h2><h2 id="c"></h2>';
    const tops: Record<string, number> = { a: 0, b: 200, c: 400 };
    let scrolled = 0;
    const spy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        return { top: (tops[this.id] ?? 0) - scrolled } as DOMRect;
      });
    const scope = effectScope();
    const { current } = scope.run(() => useScrollSpy(["a", "b", "c"]))!;
    await nextTick();
    expect(current.value).toBe("a");
    scrolled = 150;
    document.dispatchEvent(new Event("scroll"));
    expect(current.value).toBe("b");
    scope.stop();
    scrolled = 400;
    document.dispatchEvent(new Event("scroll"));
    expect(current.value).toBe("b");
    spy.mockRestore();
  });
});

describe("confirm with work, and prompt", () => {
  it("stays while the action runs, then resolves", async () => {
    host();
    let finish!: () => void;
    const answer = useConfirm().confirm({
      title: "Delete?",
      message: "For good.",
      action: () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    });
    await flushPromises();
    expect(query(".dialog")!.getAttribute("aria-describedby")).toBe(
      query(".dialog__description")!.id,
    );
    buttons()[1]!.click();
    await flushPromises();
    expect(buttons()[1]!.getAttribute("aria-busy")).toBe("true");
    press(query(".dialog")!, "Escape");
    useConfirm().cancel();
    expect(useConfirm().active.value).not.toBeNull();
    finish();
    await expect(answer).resolves.toBe(true);
    expect(useConfirm().active.value).toBeNull();
  });

  it("rejects with the error of the action, closed", async () => {
    const answer = useConfirm().confirm({
      title: "Delete?",
      action: () => {
        throw new Error("offline");
      },
    });
    void useConfirm().accept();
    await expect(answer).rejects.toThrow("offline");
    expect(useConfirm().active.value).toBeNull();
  });

  it("asks for a text, and waits for some", async () => {
    host();
    const answer = useConfirm().prompt({ title: "Rename", label: "Name", value: "Old" });
    await flushPromises();
    const input = query<HTMLInputElement>(".dialog input")!;
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("Old");
    input.value = " ";
    input.dispatchEvent(new Event("input"));
    await nextTick();
    expect(buttons()[1]!.disabled).toBe(true);
    input.value = " New ";
    input.dispatchEvent(new Event("input"));
    await nextTick();
    press(input, "Enter");
    await expect(answer).resolves.toBe("New");
    const other = useConfirm().prompt({ title: "Rename", label: "Name" });
    useConfirm().cancel();
    await expect(other).resolves.toBeNull();
  });
});

describe("toasts that wait", () => {
  it("hold while one is read, also when it goes under the pointer", async () => {
    vi.useFakeTimers();
    show(RToastHost);
    const { show: say, toasts, dismiss } = useToast();
    const id = say("One");
    say("Two");
    await nextTick();
    point(query(".toast")!, "pointerenter");
    vi.advanceTimersByTime(10_000);
    expect(toasts.value).toHaveLength(2);
    dismiss(id);
    vi.advanceTimersByTime(1800);
    expect(toasts.value).toHaveLength(0);
  });

  it("stay while loading, until the same key replaces them", async () => {
    vi.useFakeTimers();
    show(RToastHost);
    const { show: say, toasts } = useToast();
    say({ message: "Uploading", loading: true, key: "up" });
    vi.advanceTimersByTime(100_000);
    await nextTick();
    expect(query(".toast .spinner")).not.toBeNull();
    say({ message: "Failed", description: "No space left", tone: "danger", key: "up" });
    await nextTick();
    expect(query(".toast")!.getAttribute("role")).toBe("alert");
    expect(query(".toast__description")!.textContent).toBe("No space left");
    vi.advanceTimersByTime(6000);
    expect(toasts.value).toHaveLength(0);
  });
});

describe("what components gained", () => {
  it("a menu has headings and options that are on or off", async () => {
    show(RMenuHost);
    useMenu().open({
      x: 0,
      y: 0,
      items: [
        { id: "h", heading: "Order" },
        { id: "name", label: "By name", checked: true },
        { id: "date", label: "By date", checked: false },
        { id: "more", label: "More" },
      ],
    });
    await flushPromises();
    expect(query(".menu__group")!.textContent!.trim()).toBe("Order");
    const items = [...document.querySelectorAll(".menu__item")];
    expect(
      items.map((item) => [item.getAttribute("role"), item.getAttribute("aria-checked")]),
    ).toEqual([
      ["menuitemcheckbox", "true"],
      ["menuitemcheckbox", "false"],
      ["menuitem", null],
    ]);
    press(document, "ArrowDown");
    await nextTick();
    expect(items[0]!.classList.contains("is-active")).toBe(true);
  });

  it("a combobox says that it loads, and that nothing matches", async () => {
    const wrapper: any = show(RCombobox, {
      props: {
        label: "Model",
        options: [],
        loading: true,
        emptyLabel: "None",
        modelValue: "",
        "onUpdate:modelValue": (modelValue: string) => wrapper.setProps({ modelValue }),
      },
    });
    await wrapper.find("input").setValue("gpt");
    expect(query("[role=listbox] .spinner")).not.toBeNull();
    await wrapper.setProps({ loading: false });
    expect(query("[role=listbox]")!.textContent).toBe("None");
    await wrapper.find("input").trigger("keydown", { key: "ArrowDown" });
    expect(wrapper.find("input").attributes("aria-activedescendant")).toBeUndefined();
  });

  it("a segmented control skips an option that cannot be chosen", async () => {
    const options = [
      { value: "a", label: "A" },
      { value: "b", label: "B", disabled: true },
      { value: "c", label: "C" },
    ];
    const wrapper = show(RSegmented, { props: { label: "View", options, modelValue: "a" } });
    const [first, second] = wrapper.findAll("button");
    expect(second.attributes("disabled")).toBeDefined();
    await first.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")).toEqual([["c"]]);
  });

  it("a date picker takes a preset with one press", async () => {
    const wrapper = show(RDatePicker, {
      props: {
        label: "Period",
        mode: "range",
        modelValue: null,
        presets: [{ label: "March", value: () => ({ start: "2026-03-01", end: "2026-03-31" }) }],
      },
    });
    await wrapper.find("button").trigger("click");
    expect(query(".popover")!.getAttribute("aria-label")).toBe("Period");
    query<HTMLButtonElement>(".calendar__presets button")!.click();
    expect(wrapper.emitted("update:modelValue")).toEqual([
      [{ start: "2026-03-01", end: "2026-03-31" }],
    ]);
  });

  it("a table says that it loads, or that it is empty", async () => {
    const wrapper = show(RTable, {
      props: {
        label: "Runs",
        columns: [{ key: "name", title: "Name" }],
        rows: [],
        loading: true,
        emptyLabel: "No runs yet",
      },
    });
    expect(wrapper.find("table").attributes("aria-busy")).toBe("true");
    expect(wrapper.find(".table__blank .spinner").exists()).toBe(true);
    await wrapper.setProps({ loading: false });
    expect(wrapper.find(".table__blank").text()).toBe("No runs yet");
    await wrapper.setProps({ rows: [{ key: "1", label: "One" }] });
    expect(wrapper.find(".table__blank").exists()).toBe(false);
  });

  it("a dialog is described by its description", async () => {
    show(RDialog, { props: { open: true, title: "Share", description: "Anyone can listen." } });
    await nextTick();
    expect(
      query(`[id="${query(".dialog")!.getAttribute("aria-describedby")}"]`)!.textContent!.trim(),
    ).toBe("Anyone can listen.");
  });

  it("a dialog holds the page still, and two hold it until both are closed", async () => {
    const { style } = document.documentElement;
    style.overflowY = "scroll";
    const first = show(RDialog, { props: { open: true, title: "One" } });
    const second = show(RDialog, { props: { open: true, title: "Two" } });
    expect(style.overflowY).toBe("hidden");
    await second.setProps({ open: false });
    expect(style.overflowY).toBe("hidden");
    await first.setProps({ open: false });
    expect(style.overflowY).toBe("scroll");
    style.overflowY = "";
  });

  it.each([RSelect, RMultiSelect])(
    "a select says that it opens and loads, and highlights what arrives",
    async (component) => {
      const wrapper = show(component, {
        props: {
          label: "Model",
          options: [],
          loading: true,
          emptyLabel: "None",
          modelValue: component === RSelect ? null : [],
        },
      });
      await wrapper.find("button").trigger("click");
      expect(wrapper.emitted("open")).toHaveLength(1);
      expect(query(".floating .spinner")).not.toBeNull();
      expect(query(".floating")!.textContent).not.toContain("None");
      await wrapper.setProps({ loading: false, options: [{ value: "a", label: "A" }] });
      await nextTick();
      expect(query(".floating .spinner")).toBeNull();
      expect(query(".menu__item")!.classList.contains("is-active")).toBe(true);
    },
  );

  it.each([
    [RDatePicker, { modelValue: null }],
    [RTagField, { modelValue: [], removeLabel: "Remove" }],
  ])("a field hands what a form says about it to its control (%#)", (component, props) => {
    const wrapper = show(component, {
      props: { label: "Field", ...props },
      attrs: { "aria-invalid": "true", "aria-describedby": "hint", id: "it" },
    });
    const control = wrapper.find("#it");
    expect(control.element.tagName).toMatch(/BUTTON|INPUT/);
    expect(control.attributes("aria-invalid")).toBe("true");
    expect(control.attributes("aria-describedby")).toBe("hint");
  });

  it("a calendar chooses months, a range of them to its last day", async () => {
    const one = show(RCalendar, {
      props: { label: "Month", unit: "month", modelValue: "2026-03-01", min: "2026-02-10" },
    });
    const months = one.findAll(".calendar__month");
    expect(months).toHaveLength(12);
    expect(months[2].attributes("aria-pressed")).toBe("true");
    expect(months[0].attributes("disabled")).toBeDefined();
    expect(months[1].attributes("disabled")).toBeUndefined();
    await months[1].trigger("click");
    expect(one.emitted("update:modelValue")).toEqual([["2026-02-01"]]);
    const range = show(RCalendar, {
      props: {
        label: "Period",
        unit: "month",
        mode: "range",
        modelValue: { start: "2026-01-01", end: "2026-01-31" },
      },
    });
    await range.findAll(".calendar__month")[3].trigger("click");
    await range.findAll(".calendar__month")[1].trigger("click");
    expect(range.emitted("update:modelValue")).toEqual([
      [{ start: "2026-02-01", end: "2026-04-30" }],
    ]);
    await range.setProps({ modelValue: { start: "2026-02-01", end: "2026-04-30" } });
    expect(range.findAll(".calendar__month.is-between")).toHaveLength(1);
    expect(range.findAll(".calendar__month.is-selected")).toHaveLength(2);
  });
});
