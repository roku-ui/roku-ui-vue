import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick, ref } from "vue";
import {
  RCalendar,
  RColorField,
  RDatePicker,
  RNumberField,
  RPinField,
  RRating,
  useDragSelect,
} from "../src";
import { addMonths, clampDate, monthWeeks } from "../src/utils/dates";

afterEach(() => {
  document.body.innerHTML = "";
});

const day = (wrapper: any, name: string) =>
  wrapper
    .findAll(".calendar__day")
    .find((button: any) => button.attributes("aria-label").includes(name));

const rect = (left: number, top: number, size: number) => () =>
  ({ left, top, right: left + size, bottom: top + size, width: size, height: size }) as DOMRect;

function fire(target: EventTarget, type: string, x: number, y: number, pointerType = "mouse") {
  return target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      clientX: x,
      clientY: y,
      pointerType,
    }),
  );
}

/** Long enough for a few animation frames. */
const frames = () => new Promise((resolve) => setTimeout(resolve, 80));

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
  return wrapper;
}

describe("dates", () => {
  it("keeps the last day of a shorter month", () => {
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonths("2024-02-29", 12)).toBe("2025-02-28");
    expect(addMonths("2025-01-15", -1)).toBe("2024-12-15");
  });

  it("shows six weeks from the first day of the week", () => {
    const weeks = monthWeeks("2026-03-12", 1);
    expect(weeks).toHaveLength(6);
    expect(weeks[0]![0]).toBe("2026-02-23");
    expect(monthWeeks("2026-03-12", 0)[0]![0]).toBe("2026-03-01");
  });

  it("brings a date between its bounds", () => {
    expect(clampDate("2026-01-01", "2026-02-01")).toBe("2026-02-01");
    expect(clampDate("2026-05-01", undefined, "2026-02-01")).toBe("2026-02-01");
  });
});

describe("rcalendar", () => {
  const base = { locale: "en-US", weekStart: 1 };

  it("chooses a day, and not one that is ruled out", async () => {
    const wrapper = field(RCalendar, "2026-03-12", {
      ...base,
      min: "2026-03-05",
      disabledDate: (date: string) => date === "2026-03-20",
    });
    await day(wrapper, "March 20").trigger("click");
    await day(wrapper, "March 4").trigger("click");
    expect(wrapper.props("modelValue")).toBe("2026-03-12");
    await day(wrapper, "March 18").trigger("click");
    expect(wrapper.props("modelValue")).toBe("2026-03-18");
    expect(wrapper.emitted("pick")).toHaveLength(1);
  });

  it("moves with the keys, into the next month", async () => {
    const wrapper = field(RCalendar, "2026-03-30", base);
    const grid = wrapper.find("table");
    await grid.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(wrapper.find(".calendar__title").text()).toBe("April 2026");
    expect(document.activeElement?.getAttribute("aria-label")).toContain("April 6");
    await grid.trigger("keydown", { key: "Home" });
    await grid.trigger("keydown", { key: "PageUp", shiftKey: true });
    expect(wrapper.find(".calendar__title").text()).toBe("April 2025");
    expect(wrapper.findAll('[tabindex="0"]')).toHaveLength(1);
  });

  it("chooses a range in either order, once both ends are known", async () => {
    const wrapper = field(
      RCalendar,
      { start: "2026-03-01", end: "2026-03-02" },
      { ...base, mode: "range" },
    );
    await day(wrapper, "March 18").trigger("click");
    expect(wrapper.emitted("pick")).toBeUndefined();
    await day(wrapper, "March 10").trigger("click");
    expect(wrapper.props("modelValue")).toEqual({ start: "2026-03-10", end: "2026-03-18" });
    expect(wrapper.findAll(".is-between")).toHaveLength(9);
  });

  it("adds and takes away days, in order", async () => {
    const wrapper = field(RCalendar, ["2026-03-12"], { ...base, mode: "multiple" });
    await day(wrapper, "March 5").trigger("click");
    expect(wrapper.props("modelValue")).toEqual(["2026-03-05", "2026-03-12"]);
    await day(wrapper, "March 12").trigger("click");
    expect(wrapper.props("modelValue")).toEqual(["2026-03-05"]);
  });

  it("leads to another month through the heading", async () => {
    const wrapper = field(RCalendar, "2026-03-31", base);
    await wrapper.find(".calendar__title").trigger("click");
    await wrapper.findAll(".calendar__month")[1]!.trigger("click");
    expect(wrapper.find(".calendar__title").text()).toBe("February 2026");
  });
});

describe("rdatepicker", () => {
  it("writes the date, opens on it, and closes on a choice", async () => {
    const wrapper = field(RDatePicker, "2026-03-12", { locale: "en-US", clearLabel: "Clear" });
    const button = wrapper.find(".select-trigger");
    expect(button.text()).toBe("Mar 12, 2026");
    await button.trigger("click");
    await nextTick();
    await nextTick();
    expect(document.activeElement?.getAttribute("aria-label")).toContain("March 12");
    const days = [...document.querySelectorAll<HTMLElement>(".calendar__day")];
    days.find((el) => el.getAttribute("aria-label")!.includes("March 13"))!.click();
    await nextTick();
    expect(wrapper.props("modelValue")).toBe("2026-03-13");
    expect(button.attributes("aria-expanded")).toBe("false");
    await button.trigger("click");
    document.querySelector<HTMLElement>(".calendar__footer button")!.click();
    await nextTick();
    expect(wrapper.props("modelValue")).toBeNull();
  });
});

describe("rnumberfield", () => {
  it("steps without the dust of fractions, inside its bounds", async () => {
    const wrapper = field(RNumberField, 0.1, { step: 0.1, max: 0.4 });
    const input = wrapper.find("input");
    await input.trigger("keydown", { key: "ArrowUp" });
    await input.trigger("keydown", { key: "ArrowUp" });
    expect(wrapper.props("modelValue")).toBe(0.3);
    await input.trigger("keydown", { key: "PageUp" });
    expect(wrapper.props("modelValue")).toBe(0.4);
  });

  it("hands on a whole figure, and settles the rest when the field is left", async () => {
    const wrapper = field(RNumberField, 8080, { min: 1000, max: 9999 });
    const input = wrapper.find("input");
    await input.setValue("12");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([1000]);
    await input.setValue("abc");
    expect(wrapper.props("modelValue")).toBe(1000);
    expect((input.element as HTMLInputElement).value).toBe("1000");
    await input.setValue("");
    expect(wrapper.props("modelValue")).toBeNull();
  });

  it("has buttons only when they are named", async () => {
    expect(field(RNumberField, 1).findAll("button")).toHaveLength(0);
    const wrapper = field(RNumberField, 1, {
      min: 1,
      decreaseLabel: "Less",
      increaseLabel: "More",
    });
    const [less, more] = wrapper.findAll("button");
    expect(less.attributes("disabled")).toBeDefined();
    await more.trigger("click");
    expect(wrapper.props("modelValue")).toBe(2);
  });
});

describe("rcolorfield", () => {
  it("writes a colour out in full and drops what is none", async () => {
    const wrapper = field(RColorField, "#112233");
    const input = wrapper.find(".input");
    await input.setValue("abc");
    expect(wrapper.props("modelValue")).toBe("#aabbcc");
    await input.setValue("nope");
    expect((input.element as HTMLInputElement).value).toBe("#aabbcc");
    await wrapper.find('[type="color"]').setValue("#00ff00");
    expect((input.element as HTMLInputElement).value).toBe("#00ff00");
  });
});

describe("rpinfield", () => {
  it("takes a pasted code and says when it is complete", async () => {
    const wrapper = field(RPinField, "");
    await wrapper.find("input").setValue("12-34 5");
    expect(wrapper.props("modelValue")).toBe("12345");
    expect(wrapper.emitted("complete")).toBeUndefined();
    await wrapper.find("input").setValue("1234567");
    await nextTick();
    expect(wrapper.emitted("complete")).toEqual([["123456"]]);
    expect(
      wrapper
        .findAll(".pin-field__box")
        .map((box: any) => box.text())
        .join(""),
    ).toBe("123456");
  });
});

describe("rrating", () => {
  it("gives, takes back and steps", async () => {
    const wrapper = field(RRating, 0);
    await wrapper.findAll(".rating__mark")[2]!.trigger("click");
    expect(wrapper.props("modelValue")).toBe(3);
    await wrapper.findAll(".rating__mark")[2]!.trigger("click");
    expect(wrapper.props("modelValue")).toBe(0);
    await wrapper.trigger("keydown", { key: "End" });
    expect(wrapper.props("modelValue")).toBe(5);
  });

  it("only shows with readonly", async () => {
    const wrapper = field(RRating, 4.5, { readonly: true });
    expect(wrapper.attributes("role")).toBe("img");
    await wrapper.findAll(".rating__mark")[0]!.trigger("click");
    expect(wrapper.props("modelValue")).toBe(4.5);
    expect(wrapper.findAll(".rating__mark")[4]!.attributes("style")).toContain("50%");
  });
});

describe("usedragselect", () => {
  it("selects what the box touches, and starts neither on a control nor by touch", async () => {
    const onSelect = vi.fn();
    const container = ref<HTMLElement>();
    const wrapper = mount(
      {
        setup() {
          return { container, ...useDragSelect(container, { items: ".photo", onSelect }) };
        },
        template: `<div ref="container"><i class="photo" id="a" /><i class="photo" id="b" /><button>x</button></div>`,
      },
      { attachTo: document.body },
    );
    await nextTick();
    wrapper.element.getBoundingClientRect = rect(0, 0, 100);
    document.querySelector("#a")!.getBoundingClientRect = rect(10, 10, 20);
    document.querySelector("#b")!.getBoundingClientRect = rect(60, 60, 20);

    fire(document.querySelector("button")!, "pointerdown", 5, 5);
    fire(globalThis, "pointermove", 40, 40);
    fire(wrapper.element, "pointerdown", 5, 5, "touch");
    fire(globalThis, "pointermove", 40, 40);
    expect(onSelect).not.toHaveBeenCalled();

    fire(wrapper.element, "pointerdown", 5, 5);
    fire(globalThis, "pointermove", 6, 6);
    expect(onSelect).not.toHaveBeenCalled();
    fire(globalThis, "pointermove", 40, 40);
    expect(onSelect.mock.calls.at(-1)![0].map((el: HTMLElement) => el.id)).toEqual(["a"]);
    fire(globalThis, "pointermove", 90, 90);
    expect(onSelect.mock.calls.at(-1)![0]).toHaveLength(2);
    expect((wrapper.vm as any).dragging).toBe(true);
    fire(globalThis, "pointerup", 90, 90);
    expect((wrapper.vm as any).dragging).toBe(false);
  });

  it("scrolls the box around the items at its edge, and gives up on esc", async () => {
    const onCancel = vi.fn();
    const onEnd = vi.fn();
    const wrapper = mount(
      {
        setup() {
          const container = ref<HTMLElement>();
          return {
            container,
            ...useDragSelect(container, { items: ".photo", onSelect: () => {}, onCancel, onEnd }),
          };
        },
        template: `<div class="around" style="overflow-y: auto"><div ref="container"><i class="photo" /></div></div>`,
      },
      { attachTo: document.body },
    );
    await nextTick();
    const around = wrapper.element as HTMLElement;
    Object.defineProperties(around, { scrollHeight: { value: 900 }, clientHeight: { value: 100 } });
    around.getBoundingClientRect = rect(0, 0, 100);
    const inner = around.firstElementChild as HTMLElement;
    inner.getBoundingClientRect = rect(0, 0, 900);

    fire(inner, "pointerdown", 5, 40);
    fire(globalThis, "pointermove", 50, 60);
    await frames();
    expect(around.scrollTop).toBe(0);
    fire(globalThis, "pointermove", 50, 98);
    await frames();
    expect(around.scrollTop).toBeGreaterThan(0);

    globalThis.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect((wrapper.vm as any).dragging).toBe(false);
    expect(onCancel).toHaveBeenCalledOnce();
    const at = around.scrollTop;
    await frames();
    expect(around.scrollTop).toBe(at);
    fire(globalThis, "pointerup", 50, 98);
    expect(onEnd).not.toHaveBeenCalled();
  });
});
