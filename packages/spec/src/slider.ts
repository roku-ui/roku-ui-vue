import type { Page } from "./page";
import { describe, expect, it, vi } from "vitest";
import { all, get, texts } from "./page";

/** The track, 200 pixels wide: a test page lays nothing out. */
function track(): HTMLElement {
  const el = get(".scale__track");
  el.getBoundingClientRect = () =>
    ({ left: 0, width: 200, top: 0, height: 4, right: 200, bottom: 4 }) as DOMRect;
  return el;
}

/** Where the fill starts and ends. */
const ends = (): string[] => [get(".scale__fill").style.left, get(".scale__fill").style.right];
const thumb = (): HTMLElement => get("[role=slider]");

export function describeSlider(page: Page): void {
  const { field, key, point, wait } = page;
  const slider = (value: unknown, props = {}, accept?: (value: any) => unknown) =>
    field("Slider", value, props, accept);

  describe("slider", () => {
    it("is a slider named by its label, with its value read out", async () => {
      const view = await slider(50, { format: (value: number) => `${value} %` });
      const read = () =>
        [
          "aria-label",
          "aria-valuemin",
          "aria-valuemax",
          "aria-valuenow",
          "aria-valuetext",
          "tabindex",
        ].map((name) => thumb().getAttribute(name));
      expect(read()).toEqual(["Field", "0", "100", "50", "50 %", "0"]);
      await view.set({ value: 60 });
      expect(read()).toEqual(["Field", "0", "100", "60", "60 %", "0"]);
      expect(thumb().style.left).toBe("60%");
    });

    it("steps with the keys and stays within the bounds", async () => {
      const view = await slider(50, { step: 5 });
      expect(await key(thumb(), "ArrowRight")).toBe(true);
      expect(view.value()).toBe(55);
      await key(thumb(), "PageDown");
      expect(view.value()).toBe(45);
      await key(thumb(), "End");
      await key(thumb(), "ArrowUp");
      expect(view.value()).toBe(100);
    });

    it("keeps the decimals of the step", async () => {
      const view = await slider(0.7, { max: 2, step: 0.1 });
      await key(thumb(), "ArrowRight");
      expect(view.value()).toBe(0.8);
    });

    it("cannot be changed while disabled", async () => {
      const view = await slider(50, { disabled: true, resetTo: 10 });
      await key(thumb(), "ArrowRight");
      await key(thumb(), "Delete");
      await point(track(), "pointerdown", 150);
      expect(view.given).toEqual([]);
      expect([
        thumb().getAttribute("tabindex"),
        thumb().getAttribute("aria-disabled"),
        get(".scale").getAttribute("aria-disabled"),
      ]).toEqual(["-1", "true", "true"]);
    });

    it("moves the nearest thumb of a range to a press, and never past the other", async () => {
      const view = await slider([20, 80], { startLabel: "From", endLabel: "To" });
      const el = track();
      await point(el, "pointerdown", 150);
      expect(view.value()).toEqual([20, 75]);
      const [from, to] = all("[role=slider]");
      expect(document.activeElement).toBe(to);
      await point(el, "pointermove", 10);
      await point(el, "pointerup", 10);
      expect(view.value()).toEqual([20, 20]);
      expect([from!.getAttribute("aria-label"), to!.getAttribute("aria-label")]).toEqual([
        "From",
        "To",
      ]);
      expect(from!.getAttribute("aria-valuemax")).toBe("20");
    });

    it("writes the labels of the marks under the track", async () => {
      await slider(1, { max: 2, marks: [0, { value: 1, label: "Default" }, 3] });
      expect(all(".scale__tick")).toHaveLength(2);
      expect(texts(".scale__mark")).toEqual(["Default"]);
    });

    it("says once that a drag is finished, and a run of keys once they rest", async () => {
      vi.useFakeTimers();
      const view = await slider(50);
      const el = track();
      await point(el, "pointerdown", 100);
      await point(el, "pointermove", 120);
      await point(el, "pointermove", 140);
      expect(view.committed).toEqual([]);
      await point(el, "pointerup", 140);
      expect(view.committed).toEqual([70]);
      await key(thumb(), "ArrowRight");
      await key(thumb(), "ArrowRight", { shiftKey: true });
      await wait(1000);
      expect(view.committed).toEqual([70, 81]);
    });

    it("gives every doubling the same room on a log scale", async () => {
      const view = await slider(100, { min: 1, max: 10_000, scale: "log" });
      expect(thumb().style.left).toBe("50%");
      await point(track(), "pointerdown", 150);
      expect(view.value()).toBe(1000);
      await view.set({ value: 2 });
      await key(thumb(), "ArrowRight");
      expect(view.value()).toBe(3);
    });

    it("fills from the origin, to either side", async () => {
      const view = await slider(-5, { min: -10, max: 10, origin: 0 });
      expect(ends()).toEqual(["25%", "50%"]);
      await view.set({ value: 5 });
      expect(ends()).toEqual(["50%", "25%"]);
    });

    it("puts the usual value back, and catches a drag on it unless it is a fine one", async () => {
      const view = await slider(80, { resetTo: 50 });
      await key(thumb(), "Delete");
      expect(view.value()).toBe(50);
      expect(view.committed).toEqual([50]);
      const el = track();
      await point(el, "pointerdown", 101);
      expect(view.value()).toBe(50);
      await point(el, "pointermove", 111, { shiftKey: true });
      expect(view.value()).toBe(51);
      await point(el, "pointerup", 111);
      await point(el, "dblclick");
      expect(view.value()).toBe(50);
    });

    it("stays where it is when it is picked up by the thumb", async () => {
      const view = await slider(50.4, { resetTo: 50 });
      track();
      await point(thumb(), "pointerdown", 104);
      expect(view.given).toEqual([]);
      await point(thumb(), "pointermove", 114);
      expect(view.value()).toBe(55);
    });

    it("tells of a change the keys made when it goes away before they rest", async () => {
      const view = await slider(50);
      await key(thumb(), "ArrowRight");
      expect(view.committed).toEqual([]);
      await view.unmount();
      expect(view.committed).toEqual([51]);
    });

    it("tells of the value the parent kept, not the one it refused", async () => {
      const view = await slider(50, {}, (value) => Math.min(60, value));
      const el = track();
      for (const x of [180, 190]) {
        await point(el, "pointerdown", x);
        await point(el, "pointerup", x);
      }
      expect(view.given).toEqual([90, 95]);
      expect(view.committed).toEqual([60]);
      expect(thumb().style.left).toBe("60%");
    });

    it("resets a range to a pair of its own, and says when it is given a number", async () => {
      const pair = [10, 90];
      const view = await slider([20, 40], { resetTo: pair });
      await key(thumb(), "Delete");
      expect(view.value()).toEqual([10, 90]);
      expect(view.value()).not.toBe(pair);
      await view.unmount();
      const wrong = await slider([20, 40], { resetTo: 50 });
      await key(thumb(), "Delete");
      expect(wrong.given).toEqual([]);
      expect(page.warnings().join("\n")).toContain("`resetTo`");
    });

    it("is linear, and says so, on a log scale that starts at 0", async () => {
      const view = await slider(20, { scale: "log" });
      await point(track(), "pointerdown", 100);
      expect(view.value()).toBe(50);
      expect(page.warnings().join("\n")).toContain("needs a `min` above 0");
    });

    it("lets a drag reach the values beside the usual one, and comes back from past the end at once in a fine one", async () => {
      const view = await slider(80, { resetTo: 50 });
      const el = track();
      await point(el, "pointerdown", 160);
      const seen = [];
      for (const x of [102, 100, 98, 300]) {
        await point(el, "pointermove", x);
        seen.push(view.value());
      }
      await point(el, "pointermove", 260, { shiftKey: true });
      expect([...seen, view.value()]).toEqual([51, 50, 49, 100, 98]);
    });

    it("counts a double press as one change, or none where nothing changed", async () => {
      vi.useFakeTimers();
      const view = await slider(80, { resetTo: 50 });
      const el = track();
      const press = async () => {
        await point(el, "pointerdown", 20);
        await point(el, "pointerup", 20);
        await wait(200);
      };
      for (let i = 0; i < 2; i++) {
        await press();
        await press();
        await point(el, "dblclick");
        await wait(1000);
        expect(view.committed).toEqual([50]);
      }
      await press();
      await wait(1000);
      expect(view.committed).toEqual([50, 10]);
    });

    it("leaves a finger that scrolls alone, and takes one that taps or moves along", async () => {
      const view = await slider(50);
      const el = track();
      const touch = { pointerType: "touch", pointerId: 7 };
      await point(el, "pointerdown", 150, { ...touch, clientY: 0 });
      await point(el, "pointermove", 152, { ...touch, clientY: 40 });
      await point(el, "pointercancel", 152, touch);
      expect(view.value()).toBe(50);
      await point(el, "pointerdown", 150, touch);
      await point(el, "pointerup", 150, touch);
      expect(view.value()).toBe(75);
      await point(el, "pointerdown", 150, touch);
      await point(el, "pointermove", 180, touch);
      expect(view.value()).toBe(90);
      await point(el, "pointercancel", 180, touch);
      expect(view.value()).toBe(75);
    });

    it("leaves both thumbs of a range where they are when one is picked up", async () => {
      const view = await slider([20, 80]);
      track();
      const [from, to] = all("[role=slider]");
      await point(from!, "pointerdown", 44);
      await point(from!, "pointerup", 44);
      await point(to!, "pointerdown", 156);
      expect(view.given).toEqual([]);
      await point(to!, "pointermove", 146);
      expect(view.value()).toEqual([20, 75]);
    });

    it("parts two thumbs that stand together the way the drag goes", async () => {
      const cases = [
        { at: 100, press: 202, moves: [182], value: [90, 100], focus: 0 },
        { at: 0, press: -2, moves: [18], value: [0, 10], focus: 1 },
        { at: 50, press: 96, moves: [116], value: [50, 60], focus: 1 },
        { at: 50, press: 104, moves: [84], value: [40, 50], focus: 0 },
        // The hand shook the other way first.
        { at: 50, press: 100, moves: [102, 80], value: [40, 50], focus: 0 },
        // Once apart, the one that is held stops at the other.
        { at: 50, press: 100, moves: [80, 140], value: [50, 50], focus: 0 },
      ];
      for (const { at, press, moves, value, focus } of cases) {
        const view = await slider([at, at]);
        track();
        // The one drawn last is on top.
        const top = all("[role=slider]")[1]!;
        await point(top, "pointerdown", press);
        expect(view.given).toEqual([]);
        for (const x of moves) {
          await point(top, "pointermove", x);
        }
        await point(top, "pointerup", moves.at(-1));
        expect(view.value()).toEqual(value);
        expect(document.activeElement).toBe(all("[role=slider]")[focus]);
        await view.unmount();
      }
    });

    it("keeps the focus ring for the keyboard: none for a press, until a key follows", async () => {
      await slider([20, 80]);
      const el = track();
      const [from, to] = all("[role=slider]");
      const quiet = () => [from!, to!].map((thumb) => thumb.hasAttribute("data-pressed"));
      await point(el, "pointerdown", 150);
      await key(to!, "Shift");
      expect(quiet()).toEqual([false, true]);
      await point(el, "pointerup", 150);
      await key(to!, "ArrowRight");
      expect(quiet()).toEqual([false, false]);
      await point(el, "pointerdown", 150);
      await point(el, "pointerup", 150);
      await point(el, "pointerdown", 20);
      expect(quiet()).toEqual([true, false]);
      from!.blur();
      expect(quiet()).toEqual([false, false]);
    });

    it("takes a finger for a tap only where it lifts close to where it came down", async () => {
      const view = await slider(50);
      const el = track();
      const touch = { pointerType: "touch", pointerId: 7 };
      await point(el, "pointerdown", 150, { ...touch, clientY: 0 });
      await point(el, "pointermove", 150, { ...touch, clientY: 60 });
      await point(el, "pointerup", 150, { ...touch, clientY: 60 });
      expect(view.given).toEqual([]);
      await point(el, "pointerdown", 150, { ...touch, clientY: 0 });
      await point(el, "pointerup", 151, { ...touch, clientY: 4 });
      expect(view.value()).toBe(75);
    });
  });
}
