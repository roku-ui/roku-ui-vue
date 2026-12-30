import type { Presence } from "../src";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPresence } from "../src";

/** Draws what a presence lists, the way a framework does, with transitions of 100 ms. */
function draw(presence: Presence<string>): Map<number | string, HTMLElement> {
  const elements = new Map<number | string, HTMLElement>();
  function render(): void {
    const items = presence.items.get();
    for (const { key } of items) {
      if (!elements.has(key)) {
        const el = document.createElement("div");
        el.style.transitionDuration = "0.05s, 100ms";
        document.body.append(el);
        elements.set(key, el);
        presence.attach(key, el);
      }
    }
    for (const [key, el] of elements) {
      if (!items.some((item) => item.key === key)) {
        el.remove();
        elements.delete(key);
      }
    }
    presence.rendered();
  }
  presence.items.subscribe(render);
  return elements;
}

const listed = (presence: Presence<string>) =>
  presence.items.get().map(({ key, leaving }) => (leaving ? `${key} leaving` : key));

describe("presence", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("keeps what is taken away in its place until its transition is over", () => {
    const presence = createPresence<string>("x", (key) => key);
    const elements = draw(presence);
    presence.sync(["a", "b", "c"]);
    vi.advanceTimersByTime(500);
    expect(elements.get("b")!.className).toBe("");
    presence.sync(["a", "c"]);
    expect(listed(presence)).toEqual(["a", "b leaving", "c"]);
    expect(elements.get("b")!.className).toBe("x-leave-from x-leave-active");
    vi.advanceTimersByTime(40);
    expect(elements.get("b")!.className).toBe("x-leave-active x-leave-to");
    vi.advanceTimersByTime(200);
    expect(listed(presence)).toEqual(["a", "c"]);
  });

  it("enters with its classes, and drops them after", () => {
    const presence = createPresence<string>("x", (key) => key);
    const elements = draw(presence);
    presence.sync(["a"]);
    expect(elements.get("a")!.className).toBe("x-enter-from x-enter-active");
    vi.advanceTimersByTime(500);
    expect(elements.get("a")!.className).toBe("");
  });

  it("stays when it comes back while it leaves", () => {
    const presence = createPresence<string>("x", (key) => key);
    const elements = draw(presence);
    presence.sync(["a"]);
    vi.advanceTimersByTime(500);
    const el = elements.get("a")!;
    presence.sync([]);
    presence.sync(["a"]);
    vi.advanceTimersByTime(500);
    expect(listed(presence)).toEqual(["a"]);
    expect(elements.get("a")).toBe(el);
    expect(el.className).toBe("");
  });

  it("says nothing when nothing changed", () => {
    const presence = createPresence<string>("x", (key) => key);
    presence.sync(["a"]);
    const listener = vi.fn();
    presence.items.subscribe(listener);
    presence.sync(["a"]);
    expect(listener).not.toHaveBeenCalled();
  });
});
