import type { TreeNode } from "../src";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import {
  RPagination,
  RSlider,
  RTable,
  RTagField,
  RTimeField,
  RTree,
  useHotkey,
  useRovingFocus,
  useSortable,
} from "../src";

const mounted: Array<{ unmount: () => void }> = [];

// A list left open would count as an open layer in the next test.
afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = "";
});

/** Mounts a component with a v-model that works. */
function field(component: any, value: unknown, props: Record<string, unknown> = {}) {
  const wrapper: any = mount(component, {
    attachTo: document.body,
    props: {
      label: "Field",
      modelValue: value,
      "onUpdate:modelValue": (next: unknown) => wrapper.setProps({ modelValue: next }),
      ...props,
    },
  });
  mounted.push(wrapper);
  return wrapper;
}

function press(
  target: Element | Document,
  key: string,
  init: KeyboardEventInit = {},
): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

const pages = (wrapper: any) =>
  wrapper
    .findAll(".pagination__item:not(.pagination__step), .pagination__gap")
    .map((item: any) => item.text());

describe("rpagination", () => {
  it("shows the ends, the neighbours and the gaps, always as many", async () => {
    const wrapper = field(RPagination, 1, { count: 20 });
    expect(pages(wrapper)).toEqual(["1", "2", "3", "4", "5", "…", "20"]);
    await wrapper.setProps({ modelValue: 10 });
    expect(pages(wrapper)).toEqual(["1", "…", "9", "10", "11", "…", "20"]);
    await wrapper.setProps({ modelValue: 19 });
    expect(pages(wrapper)).toEqual(["1", "…", "16", "17", "18", "19", "20"]);
    await wrapper.setProps({ count: 6 });
    expect(pages(wrapper)).toEqual(["1", "2", "3", "4", "5", "6"]);
  });

  it("goes to a page, and not past the ends", async () => {
    const wrapper = field(RPagination, 1, {
      count: 3,
      previousLabel: "Previous",
      nextLabel: "Next",
    });
    const [previous, next] = [
      wrapper.find('[aria-label="Previous"]'),
      wrapper.find('[aria-label="Next"]'),
    ];
    expect(previous.attributes("disabled")).toBeDefined();
    await next.trigger("click");
    expect(wrapper.props("modelValue")).toBe(2);
    await wrapper
      .findAll(".pagination__item")
      .find((item: any) => item.text() === "3")
      .trigger("click");
    expect(wrapper.props("modelValue")).toBe(3);
    expect(wrapper.find('[aria-current="page"]').text()).toBe("3");
    expect(wrapper.find('[aria-label="Next"]').attributes("disabled")).toBeDefined();
  });

  it("makes each page a link where pages have addresses", () => {
    const wrapper = field(RPagination, 2, { count: 3, href: (page: number) => `?page=${page}` });
    expect(wrapper.findAll("a").map((link: any) => link.attributes("href"))).toEqual([
      "?page=1",
      "?page=2",
      "?page=3",
    ]);
  });
});

function track(wrapper: any): HTMLElement {
  const el = wrapper.find(".scale__track").element as HTMLElement;
  el.getBoundingClientRect = () =>
    ({ left: 0, width: 200, top: 0, height: 4, right: 200, bottom: 4 }) as DOMRect;
  return el;
}

function point(
  target: EventTarget,
  type: string,
  clientX: number,
  init: PointerEventInit = {},
): void {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, ...init }),
  );
}

describe("rslider", () => {
  it("steps with the keys and stays within the bounds", async () => {
    const wrapper = field(RSlider, 50, { step: 5 });
    const thumb = wrapper.find("[role=slider]");
    await thumb.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.props("modelValue")).toBe(55);
    await thumb.trigger("keydown", { key: "PageDown" });
    expect(wrapper.props("modelValue")).toBe(45);
    await thumb.trigger("keydown", { key: "End" });
    await thumb.trigger("keydown", { key: "ArrowUp" });
    expect(wrapper.props("modelValue")).toBe(100);
  });

  it("keeps the decimals of the step", async () => {
    const wrapper = field(RSlider, 0.7, { max: 2, step: 0.1 });
    await wrapper.find("[role=slider]").trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.props("modelValue")).toBe(0.8);
  });

  it("moves the nearest thumb of a range to a press, and never past the other", async () => {
    const wrapper = field(RSlider, [20, 80], { startLabel: "From", endLabel: "To" });
    const el = track(wrapper);
    point(el, "pointerdown", 150);
    await nextTick();
    expect(wrapper.props("modelValue")).toEqual([20, 75]);
    point(el, "pointermove", 10);
    point(el, "pointerup", 10);
    await nextTick();
    expect(wrapper.props("modelValue")).toEqual([20, 20]);
    const [from, to] = wrapper.findAll("[role=slider]");
    expect([from.attributes("aria-label"), to.attributes("aria-label")]).toEqual(["From", "To"]);
    expect(from.attributes("aria-valuemax")).toBe("20");
  });

  it("writes the labels of the marks under the track", () => {
    const wrapper = field(RSlider, 1, { max: 2, marks: [0, { value: 1, label: "Default" }] });
    expect(wrapper.findAll(".scale__tick")).toHaveLength(2);
    expect(wrapper.find(".scale__marks").text()).toBe("Default");
  });

  it("says once that a drag is finished, and a run of keys once they rest", async () => {
    vi.useFakeTimers();
    const wrapper = field(RSlider, 50);
    const el = track(wrapper);
    point(el, "pointerdown", 100);
    point(el, "pointermove", 120);
    point(el, "pointermove", 140);
    await nextTick();
    expect(wrapper.emitted("change")).toBeUndefined();
    point(el, "pointerup", 140);
    await nextTick();
    expect(wrapper.emitted("change")).toEqual([[70]]);
    const thumb = wrapper.find("[role=slider]");
    await thumb.trigger("keydown", { key: "ArrowRight" });
    await thumb.trigger("keydown", { key: "ArrowRight", shiftKey: true });
    vi.advanceTimersByTime(1000);
    await nextTick();
    expect(wrapper.emitted("change")).toEqual([[70], [81]]);
    vi.useRealTimers();
  });

  it("gives every doubling the same room on a log scale", async () => {
    const wrapper = field(RSlider, 100, { min: 1, max: 10_000, scale: "log" });
    expect(wrapper.find(".scale__thumb").attributes("style")).toContain("left: 50%");
    point(track(wrapper), "pointerdown", 150);
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(1000);
    await wrapper.setProps({ modelValue: 2 });
    await wrapper.find("[role=slider]").trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.props("modelValue")).toBe(3);
  });

  it("fills from the origin, to either side", async () => {
    const wrapper = field(RSlider, -5, { min: -10, max: 10, origin: 0 });
    expect(wrapper.find(".scale__fill").attributes("style")).toBe("left: 25%; right: 50%;");
    await wrapper.setProps({ modelValue: 5 });
    expect(wrapper.find(".scale__fill").attributes("style")).toBe("left: 50%; right: 25%;");
  });

  it("puts the usual value back, and catches a drag on it unless it is a fine one", async () => {
    const wrapper = field(RSlider, 80, { resetTo: 50 });
    await wrapper.find("[role=slider]").trigger("keydown", { key: "Delete" });
    expect(wrapper.props("modelValue")).toBe(50);
    expect(wrapper.emitted("change")).toEqual([[50]]);
    const el = track(wrapper);
    point(el, "pointerdown", 101);
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(50);
    point(el, "pointermove", 111, { shiftKey: true });
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(51);
    point(el, "pointerup", 111);
    await wrapper.find(".scale__track").trigger("dblclick");
    expect(wrapper.props("modelValue")).toBe(50);
  });

  it("stays where it is when it is picked up by the thumb", async () => {
    const wrapper = field(RSlider, 50);
    track(wrapper);
    const thumb = wrapper.find(".scale__thumb").element;
    point(thumb, "pointerdown", 104);
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(50);
    point(thumb, "pointermove", 114);
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(55);
  });

  it("is not changed by a press on the thumb that does not move", async () => {
    const wrapper = field(RSlider, 50.4, { resetTo: 50 });
    track(wrapper);
    const thumb = wrapper.find(".scale__thumb").element;
    point(thumb, "pointerdown", 101);
    point(thumb, "pointermove", 101);
    point(thumb, "pointerup", 101);
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(50.4);
  });

  it("tells of a change the keys made when it goes away before they rest", async () => {
    const onChange = vi.fn();
    const wrapper = field(RSlider, 50, { onChange });
    await wrapper.find("[role=slider]").trigger("keydown", { key: "ArrowRight" });
    expect(onChange).not.toHaveBeenCalled();
    wrapper.unmount();
    expect(onChange.mock.calls).toEqual([[51]]);
  });

  it("tells of the value the parent kept, not the one it refused", async () => {
    const wrapper: any = mount(RSlider, {
      attachTo: document.body,
      props: {
        label: "Field",
        modelValue: 50,
        "onUpdate:modelValue": (value: any) =>
          wrapper.setProps({ modelValue: Math.min(60, value) }),
      },
    });
    const el = track(wrapper);
    for (const x of [180, 190]) {
      point(el, "pointerdown", x);
      point(el, "pointerup", x);
      await nextTick();
      await nextTick();
    }
    expect(wrapper.emitted("change")).toEqual([[60]]);
    wrapper.unmount();
  });

  it("resets a range to a pair of its own, and not to a number", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const pair = [10, 90];
    const wrapper = field(RSlider, [20, 40], { resetTo: pair });
    await wrapper.find("[role=slider]").trigger("keydown", { key: "Delete" });
    expect(wrapper.props("modelValue")).toEqual([10, 90]);
    expect(wrapper.props("modelValue")).not.toBe(pair);
    expect(warn).not.toHaveBeenCalled();
    const wrong = field(RSlider, [20, 40], { resetTo: 50 });
    await wrong.find("[role=slider]").trigger("keydown", { key: "Delete" });
    expect(wrong.props("modelValue")).toEqual([20, 40]);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("is linear, and says so, on a log scale that starts at 0", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const wrapper = field(RSlider, 20, { scale: "log" });
    point(track(wrapper), "pointerdown", 100);
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(50);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("comes back from past the end at once in a fine drag", async () => {
    const wrapper = field(RSlider, 50);
    const el = track(wrapper);
    point(el, "pointerdown", 180);
    point(el, "pointermove", 300);
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(100);
    point(el, "pointermove", 260, { shiftKey: true });
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(98);
  });

  it("lets a drag reach the values beside the usual one", async () => {
    const wrapper = field(RSlider, 80, { resetTo: 50 });
    const el = track(wrapper);
    point(el, "pointerdown", 160);
    const seen = [];
    for (const x of [102, 100, 98]) {
      point(el, "pointermove", x);
      await nextTick();
      seen.push(wrapper.props("modelValue"));
    }
    expect(seen).toEqual([51, 50, 49]);
  });

  it("counts a double press as one change, or none where nothing changed", async () => {
    vi.useFakeTimers();
    const wrapper = field(RSlider, 80, { resetTo: 50 });
    const el = track(wrapper);
    const twice = async () => {
      for (let i = 0; i < 2; i++) {
        point(el, "pointerdown", 20);
        point(el, "pointerup", 20);
        await nextTick();
        vi.advanceTimersByTime(200);
      }
      el.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
      await nextTick();
      vi.advanceTimersByTime(1000);
      await nextTick();
    };
    await twice();
    expect(wrapper.emitted("change")).toEqual([[50]]);
    await twice();
    expect(wrapper.emitted("change")).toEqual([[50]]);
    point(el, "pointerdown", 20);
    point(el, "pointerup", 20);
    vi.advanceTimersByTime(1000);
    await nextTick();
    expect(wrapper.emitted("change")).toEqual([[50], [10]]);
    vi.useRealTimers();
  });

  it("leaves a finger that scrolls alone, and takes one that taps or moves along", async () => {
    const wrapper = field(RSlider, 50);
    const el = track(wrapper);
    const touch = { pointerType: "touch", pointerId: 7 };
    point(el, "pointerdown", 150, { ...touch, clientY: 0 });
    point(el, "pointermove", 152, { ...touch, clientY: 40 });
    point(el, "pointercancel", 152, touch);
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(50);
    point(el, "pointerdown", 150, touch);
    point(el, "pointerup", 150, touch);
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(75);
    point(el, "pointerdown", 150, touch);
    point(el, "pointermove", 180, touch);
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(90);
    point(el, "pointercancel", 180, touch);
    await nextTick();
    expect(wrapper.props("modelValue")).toBe(75);
  });
});

async function type(wrapper: any, text: string) {
  const input = wrapper.find("input");
  input.element.value = text;
  await input.trigger("input");
  return input;
}

describe("rtagfield", () => {
  it("makes a tag on enter and on a comma, and leaves a refused one in the field", async () => {
    const wrapper = field(RTagField, ["a"], {
      removeLabel: "Remove",
      validate: (value: string) => value !== "bad",
    });
    let input = await type(wrapper, "b");
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.props("modelValue")).toEqual(["a", "b"]);
    input = await type(wrapper, "c,d");
    expect(wrapper.props("modelValue")).toEqual(["a", "b", "c"]);
    expect(input.element.value).toBe("d");
    input = await type(wrapper, "a");
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.props("modelValue")).toEqual(["a", "b", "c"]);
    expect(input.attributes("aria-invalid")).toBe("true");
    input = await type(wrapper, "bad");
    await input.trigger("keydown", { key: "Enter" });
    expect(input.element.value).toBe("bad");
  });

  it("takes the last tag back with backspace, and removes one by its button", async () => {
    const wrapper = field(RTagField, ["a", "b", "c"], { removeLabel: "Remove" });
    await wrapper.find("input").trigger("keydown", { key: "Backspace" });
    expect(wrapper.props("modelValue")).toEqual(["a", "b"]);
    expect(wrapper.find("input").element.value).toBe("c");
    await wrapper.findAll(".tag-field__remove")[0].trigger("click");
    expect(wrapper.props("modelValue")).toEqual(["b"]);
  });

  it("makes several tags of pasted text", async () => {
    const wrapper = field(RTagField, [], { removeLabel: "Remove" });
    const event = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(event, "clipboardData", { value: { getData: () => "x, y\nz" } });
    wrapper.find("input").element.dispatchEvent(event);
    await nextTick();
    expect(wrapper.props("modelValue")).toEqual(["x", "y", "z"]);
  });

  it("offers the options not taken, and takes one with the keys", async () => {
    const wrapper = field(RTagField, ["bug"], {
      removeLabel: "Remove",
      options: ["bug", "docs", "design"],
    });
    const input = await type(wrapper, "d");
    expect(
      [...document.querySelectorAll("[role=option]")].map((option) => option.textContent?.trim()),
    ).toEqual(["docs", "design"]);
    await input.trigger("keydown", { key: "ArrowDown" });
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.props("modelValue")).toEqual(["bug", "docs"]);
  });
});

async function enter(wrapper: any, text: string) {
  const input = wrapper.find("input");
  input.element.value = text;
  await input.trigger("input");
  await input.trigger("keydown", { key: "Enter" });
  return input;
}

describe("rtimefield", () => {
  it.each([
    ["930", "09:30"],
    ["9:30", "09:30"],
    ["21.05", "21:05"],
    ["9:30 pm", "21:30"],
    ["12am", "00:00"],
    ["午後9時", "21:00"],
    ["１８：４５", "18:45"],
  ])("reads %s as %s", async (text, time) => {
    const wrapper = field(RTimeField, null, { locale: "en-GB" });
    await enter(wrapper, text);
    expect(wrapper.props("modelValue")).toBe(time);
  });

  it.each([
    ["9:30:15", "09:30:15"],
    ["93015", "09:30:15"],
    ["9:30:15 pm", "21:30:15"],
    ["9:30", "09:30:00"],
    ["21時5分7秒", "21:05:07"],
  ])("with seconds, reads %s as %s", async (text, time) => {
    const wrapper = field(RTimeField, null, { locale: "en-GB", seconds: true });
    const input = await enter(wrapper, text);
    expect(wrapper.props("modelValue")).toBe(time);
    // Shown with its seconds, whether the hour has a leading zero or not.
    expect(input.element.value.padStart(8, "0")).toBe(time);
  });

  it("without seconds, leaves typed seconds out", async () => {
    const wrapper = field(RTimeField, null, { locale: "en-GB" });
    await enter(wrapper, "9:30:45");
    expect(wrapper.props("modelValue")).toBe("09:30");
  });

  it("with seconds, keeps a time to the second within min and max", async () => {
    const wrapper = field(RTimeField, null, {
      locale: "en-GB",
      seconds: true,
      min: "08:00:30",
      max: "18:00",
    });
    await enter(wrapper, "8:00:10");
    expect(wrapper.props("modelValue")).toBe("08:00:30");
    await enter(wrapper, "18:00:05");
    expect(wrapper.props("modelValue")).toBe("18:00:00");
  });

  it("puts back what is not a time, and empties on an empty field", async () => {
    const wrapper = field(RTimeField, "10:00", { locale: "en-GB" });
    let input = await enter(wrapper, "25:00");
    expect(wrapper.props("modelValue")).toBe("10:00");
    expect(input.element.value).toBe("10:00");
    input = await enter(wrapper, "");
    expect(wrapper.props("modelValue")).toBeNull();
  });

  it("brings a time back within the bounds", async () => {
    const wrapper = field(RTimeField, null, { locale: "en-GB", min: "08:00", max: "20:00" });
    await enter(wrapper, "6");
    expect(wrapper.props("modelValue")).toBe("08:00");
  });

  it("writes the time in the way of the locale", () => {
    expect(field(RTimeField, "21:30", { locale: "en-US" }).find("input").element.value).toMatch(
      /^9:30\sPM$/,
    );
  });

  it("offers the times every step, and takes one with the keys", async () => {
    const wrapper = field(RTimeField, "09:00", {
      locale: "en-GB",
      min: "08:00",
      max: "10:00",
      step: 30,
    });
    const input = wrapper.find("input");
    await input.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    // Written as the locale writes them: 8:00 or 08:00.
    expect(
      [...document.querySelectorAll("[role=option]")].map((option) =>
        option.textContent?.trim().replace(/^0/, ""),
      ),
    ).toEqual(["8:00", "8:30", "9:00", "9:30", "10:00"]);
    expect(document.querySelector(".menu__item.is-active")?.getAttribute("aria-selected")).toBe(
      "true",
    );
    await input.trigger("keydown", { key: "ArrowDown" });
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.props("modelValue")).toBe("09:30");
  });
});

function hostView() {
  return h("div", [h("input", { id: "text" }), h("button", { id: "go" })]);
}

function host(keys: string | string[], options = {}) {
  const handler = vi.fn();
  const wrapper = mount(
    defineComponent({
      setup() {
        useHotkey(keys, handler, options);
        return hostView;
      },
    }),
    { attachTo: document.body },
  );
  mounted.push(wrapper);
  return { handler, wrapper };
}

describe("usehotkey", () => {
  it("calls on its key, with ctrl or ⌘ as mod, and prevents the default", () => {
    const { handler } = host("mod+k");
    expect(press(document.body, "k").defaultPrevented).toBe(false);
    const event = press(document.body, "k", { ctrlKey: true, code: "KeyK" });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    press(document.body, "k", { ctrlKey: true, shiftKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("takes the letter under the finger, whatever the layout made of it", () => {
    const { handler } = host("alt+n");
    press(document.body, "˜", { altKey: true, code: "KeyN" });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("stays out of a field, unless the key holds a modifier", () => {
    const { handler } = host(["/", "mod+k"]);
    press(document.querySelector("#text")!, "/");
    expect(handler).not.toHaveBeenCalled();
    press(document.querySelector("#go")!, "/");
    expect(handler).toHaveBeenCalledTimes(1);
    press(document.querySelector("#text")!, "k", { ctrlKey: true });
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it("takes ? with or without shift, and leaves a key already taken", () => {
    const { handler } = host("?");
    press(document.body, "?", { shiftKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
    const event = new KeyboardEvent("keydown", { key: "?", bubbles: true, cancelable: true });
    event.preventDefault();
    document.body.dispatchEvent(event);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("calls on a sequence pressed within a second, and takes its first key", () => {
    vi.useFakeTimers();
    try {
      const { handler } = host(["g i", "g g"]);
      const first = press(document.body, "g");
      expect(first.defaultPrevented).toBe(true);
      expect(handler).not.toHaveBeenCalled();
      press(document.body, "Shift");
      press(document.body, "i");
      expect(handler).toHaveBeenCalledTimes(1);
      // g g: the second g finishes it, after a first g that began nothing else.
      press(document.body, "g");
      press(document.body, "g");
      expect(handler).toHaveBeenCalledTimes(2);
      // Too slow, or another key between: nothing.
      press(document.body, "g");
      vi.advanceTimersByTime(1500);
      press(document.body, "i");
      press(document.body, "g");
      press(document.body, "x");
      press(document.body, "i");
      expect(handler).toHaveBeenCalledTimes(2);
      // A key typed into a field breaks it.
      press(document.body, "g");
      press(document.querySelector("#text")!, "a");
      press(document.body, "i");
      expect(handler).toHaveBeenCalledTimes(2);
      // A wrong second key that starts the sequence again starts it.
      press(document.body, "g");
      press(document.body, "g");
      press(document.body, "g");
      press(document.body, "i");
      expect(handler).toHaveBeenCalledTimes(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops listening with the component, or when told", async () => {
    const on = ref(false);
    const { handler, wrapper } = host("n", { when: on });
    press(document.body, "n");
    expect(handler).not.toHaveBeenCalled();
    on.value = true;
    press(document.body, "n");
    expect(handler).toHaveBeenCalledTimes(1);
    mounted.splice(mounted.indexOf(wrapper), 1);
    wrapper.unmount();
    press(document.body, "n");
    expect(handler).toHaveBeenCalledTimes(1);
  });
});

function toolbar(orientation?: "horizontal" | "vertical") {
  const wrapper = mount(
    defineComponent({
      setup() {
        const el = ref<HTMLElement>();
        useRovingFocus(el, { orientation });
        return () =>
          h("div", { ref: el, role: "toolbar" }, [
            h("button", { id: "a" }, "a"),
            h("button", { id: "b", disabled: true }, "b"),
            h("input", { id: "c" }),
            h("button", { id: "d" }, "d"),
          ]);
      },
    }),
    { attachTo: document.body },
  );
  mounted.push(wrapper);
}
const tabbable = () => [...document.querySelectorAll('[tabindex="0"]')].map((el) => el.id);

describe("userovingfocus", () => {
  it("leaves one tab stop, and moves it with the arrows past what is disabled", async () => {
    toolbar();
    await nextTick();
    expect(tabbable()).toEqual(["a"]);
    document.querySelector<HTMLElement>("#a")!.focus();
    press(document.activeElement!, "ArrowRight");
    expect(document.activeElement?.id).toBe("c");
    expect(tabbable()).toEqual(["c"]);
    // The field keeps the arrows that move its caret.
    press(document.activeElement!, "ArrowRight");
    expect(document.activeElement?.id).toBe("c");
    document.querySelector<HTMLElement>("#d")!.focus();
    press(document.activeElement!, "ArrowRight");
    expect(document.activeElement?.id).toBe("a");
    press(document.activeElement!, "End");
    expect(document.activeElement?.id).toBe("d");
  });

  it("moves with up and down when vertical", async () => {
    toolbar("vertical");
    await nextTick();
    document.querySelector<HTMLElement>("#a")!.focus();
    press(document.activeElement!, "ArrowRight");
    expect(document.activeElement?.id).toBe("a");
    press(document.activeElement!, "ArrowDown");
    expect(document.activeElement?.id).toBe("c");
  });
});

async function list(handle?: string, axis?: "grid") {
  const items = ref(axis ? ["a", "b", "c", "d", "e", "f"] : ["a", "b", "c", "d"]);
  const moves: Array<[number, number]> = [];
  const wrapper = mount(
    defineComponent({
      setup() {
        const el = ref<HTMLElement>();
        useSortable(el, {
          items: ".row",
          handle,
          axis,
          onMove: (from, to) => {
            moves.push([from, to]);
            const [item] = items.value.splice(from, 1);
            items.value.splice(to, 0, item!);
          },
        });
        return () =>
          h(
            "ul",
            { ref: el },
            items.value.map((item) =>
              h("li", { key: item, class: "row", id: item, tabindex: 0 }, [
                h("button", { class: "sort-handle", id: `${item}-grip` }),
                item,
              ]),
            ),
          );
      },
    }),
    { attachTo: document.body },
  );
  mounted.push(wrapper);
  await nextTick();
  // Rows 20px tall, one after another; or tiles 50px square, three to a row. Each where it is now.
  for (const row of document.querySelectorAll<HTMLElement>(".row")) {
    row.getBoundingClientRect = () => {
      const i = [...document.querySelectorAll(".row")].indexOf(row);
      const [left, top, size] = axis ? [(i % 3) * 50, Math.floor(i / 3) * 50, 50] : [0, i * 20, 20];
      return {
        top,
        bottom: top + size,
        height: size,
        left,
        right: left + (axis ? 50 : 100),
        width: axis ? 50 : 100,
      } as DOMRect;
    };
  }
  return { items, moves, wrapper };
}
function pointer(target: EventTarget, type: string, y: number, x = 10) {
  point(target, type, x, { clientY: y, pointerType: "mouse" });
}

describe("usesortable", () => {
  it("moves an item to where it is dropped, and the others out of its way", async () => {
    const { items, moves } = await list();
    const row = document.querySelector("#a")!;
    pointer(row, "pointerdown", 10);
    pointer(globalThis, "pointermove", 30);
    pointer(globalThis, "pointermove", 55);
    expect(row.classList.contains("is-dragging")).toBe(true);
    expect(document.querySelector<HTMLElement>("#b")!.style.transform).toContain("-20px");
    expect(document.querySelector<HTMLElement>("#d")!.style.transform).toBe("");
    pointer(globalThis, "pointerup", 55);
    await nextTick();
    expect(moves).toEqual([[0, 2]]);
    expect(items.value).toEqual(["b", "c", "a", "d"]);
    expect(document.querySelector<HTMLElement>("#b")!.style.transform).toBe("");
  });

  it("puts the item back on esc", async () => {
    const { moves } = await list();
    pointer(document.querySelector("#d")!, "pointerdown", 70);
    pointer(globalThis, "pointermove", 10);
    press(globalThis as unknown as Element, "Escape");
    pointer(globalThis, "pointerup", 10);
    expect(moves).toEqual([]);
  });

  it("drags only by the grip when there is one", async () => {
    const { moves } = await list(".sort-handle");
    pointer(document.querySelector("#a")!, "pointerdown", 10);
    pointer(globalThis, "pointermove", 55);
    pointer(globalThis, "pointerup", 55);
    pointer(document.querySelector("#a-grip")!, "pointerdown", 10);
    pointer(globalThis, "pointermove", 55);
    pointer(globalThis, "pointerup", 55);
    expect(moves).toEqual([[0, 2]]);
  });

  it("moves the focused item with alt and an arrow, and keeps the focus on it", async () => {
    const { items } = await list(".sort-handle");
    document.querySelector<HTMLElement>("#b-grip")!.focus();
    press(document.activeElement!, "ArrowUp", { altKey: true });
    await nextTick();
    expect(items.value).toEqual(["b", "a", "c", "d"]);
    expect(document.activeElement?.id).toBe("b-grip");
    press(document.activeElement!, "ArrowUp", { altKey: true });
    expect(items.value).toEqual(["b", "a", "c", "d"]);
  });

  it("in a grid, moves an item to the place nearest where it is dropped, over the rows", async () => {
    const { items, moves } = await list(undefined, "grid");
    const tile = document.querySelector("#a")!;
    pointer(tile, "pointerdown", 25, 25);
    // Down a row and one to the right: the place of e.
    pointer(globalThis, "pointermove", 50, 50);
    pointer(globalThis, "pointermove", 75, 75);
    // b, c and d move back a place each; d from the start of its row to the end of the row before.
    expect(document.querySelector<HTMLElement>("#b")!.style.transform).toBe(
      "translate3d(-50px, 0px, 0)",
    );
    expect(document.querySelector<HTMLElement>("#d")!.style.transform).toBe(
      "translate3d(100px, -50px, 0)",
    );
    expect(document.querySelector<HTMLElement>("#f")!.style.transform).toBe("");
    pointer(globalThis, "pointerup", 75, 75);
    await nextTick();
    expect(moves).toEqual([[0, 4]]);
    expect(items.value).toEqual(["b", "c", "d", "e", "a", "f"]);
  });

  it("in a grid, moves the focused item by a row with alt and up or down", async () => {
    const { items } = await list(undefined, "grid");
    document.querySelector<HTMLElement>("#b")!.focus();
    press(document.activeElement!, "ArrowDown", { altKey: true });
    await nextTick();
    expect(items.value).toEqual(["a", "c", "d", "e", "b", "f"]);
    expect(document.activeElement?.id).toBe("b");
    press(document.activeElement!, "ArrowRight", { altKey: true });
    await nextTick();
    expect(items.value).toEqual(["a", "c", "d", "e", "f", "b"]);
  });
});

const many: TreeNode[] = Array.from({ length: 500 }, (_, i) => ({
  key: `n${i}`,
  label: `Node ${i}`,
}));

describe("virtual rows", () => {
  it("draws only some rows of a long tree, and the rest when the keys go there", async () => {
    const current = ref<string>();
    const wrapper = mount(RTree, {
      attachTo: document.body,
      props: {
        nodes: many,
        label: "Nodes",
        virtual: true,
        current: current.value,
        "onUpdate:current": (key: string | undefined) => wrapper.setProps({ current: key }),
      },
    });
    await nextTick();
    const drawn = wrapper.findAll("[role=treeitem]");
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn.length).toBeLessThan(100);
    expect(wrapper.findAll(".tree__spacer")).toHaveLength(2);
    expect(wrapper.find('[tabindex="0"]').text()).toBe("Node 0");
    (wrapper.find('[tabindex="0"]').element as HTMLElement).focus();
    press(document.activeElement!, "End");
    await nextTick();
    await nextTick();
    expect(wrapper.props("current")).toBe("n499");
    expect(document.activeElement?.textContent).toContain("Node 499");
    wrapper.unmount();
  });

  it("keeps the current row drawn, in its place, however far the view is from it", async () => {
    const wrapper = mount(RTree, {
      attachTo: document.body,
      props: {
        nodes: many,
        label: "Nodes",
        virtual: true,
        current: "n300",
        "onUpdate:current": (key: string | undefined) => wrapper.setProps({ current: key }),
      },
    });
    await nextTick();
    await nextTick();
    const labels = () =>
      wrapper.findAll("[role=treeitem]").map((row) => row.attributes("id")!.replace(/^.*-/, ""));
    // The rows in view, a gap standing for those left out, then the current one.
    const drawn = labels();
    expect(drawn.at(-1)).toBe("n300");
    expect(drawn.length).toBeLessThan(100);
    const spacers = wrapper.findAll(".tree__spacer");
    expect(spacers).toHaveLength(3);
    // Tab comes back to it, and the keys go on from it.
    const row = wrapper.find('[tabindex="0"]');
    expect(row.text()).toContain("Node 300");
    (row.element as HTMLElement).focus();
    press(document.activeElement!, "ArrowDown");
    await nextTick();
    await nextTick();
    expect(wrapper.props("current")).toBe("n301");
    expect(document.activeElement?.textContent).toContain("Node 301");
    expect(labels()).not.toContain("n300");
    // Page Down goes a page on; without a layout to measure, ten rows.
    press(document.activeElement!, "PageDown");
    await nextTick();
    await nextTick();
    expect(wrapper.props("current")).toBe("n311");
    expect(document.activeElement?.textContent).toContain("Node 311");
    wrapper.unmount();
  });

  it("draws every row without it", () => {
    const wrapper = mount(RTable, {
      props: { columns: [{ key: "label", title: "Name" }], rows: many, label: "Nodes" },
    });
    expect(wrapper.findAll(".table__row")).toHaveLength(500);
    expect(wrapper.find(".table__spacer").exists()).toBe(false);
  });

  it("numbers the rows of a virtual table", async () => {
    const wrapper = mount(RTable, {
      attachTo: document.body,
      props: {
        columns: [{ key: "label", title: "Name" }],
        rows: many,
        label: "Nodes",
        virtual: true,
      },
    });
    await nextTick();
    expect(wrapper.find("table").attributes("aria-rowcount")).toBe("501");
    expect(wrapper.findAll(".table__row")[1]!.attributes("aria-rowindex")).toBe("3");
    expect(wrapper.findAll(".table__row").length).toBeLessThan(100);
    wrapper.unmount();
  });
});
