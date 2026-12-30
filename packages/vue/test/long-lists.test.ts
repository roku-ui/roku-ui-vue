import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, effectScope, h, nextTick, ref } from "vue";
import { useLazyMount, useListCursor, useProgressiveFill } from "../src";

const settle = () => new Promise((resolve) => setTimeout(resolve, 80));

describe("useprogressivefill", () => {
  it("draws a few at a time until all are drawn, and draws what is added after at once", async () => {
    const count = ref(50);
    const scope = effectScope();
    const { start, end, done, reveal, restart } = scope.run(() => useProgressiveFill(count))!;
    expect(end.value).toBeLessThan(50);
    for (let i = 0; i < 100 && !done.value; i++) {
      await settle();
    }
    expect([start.value, end.value]).toEqual([0, 50]);
    count.value = 51;
    await nextTick();
    expect(end.value).toBe(51);
    // Another list: from nothing again, and a jump draws what it needs.
    restart();
    expect(end.value).toBeLessThan(51);
    reveal(40);
    expect(end.value).toBe(41);
    scope.stop();
  });

  it("from the end, draws the latest first", async () => {
    const scope = effectScope();
    const { start, end, reveal } = scope.run(() => useProgressiveFill(100, { fromEnd: true }))!;
    expect(end.value).toBe(100);
    expect(start.value).toBeGreaterThan(50);
    reveal(10);
    expect(start.value).toBe(10);
    scope.stop();
  });
});

describe("uselazymount", () => {
  let observers: Array<{ callback: IntersectionObserverCallback; watched: Set<Element> }> = [];

  afterEach(() => {
    vi.unstubAllGlobals();
    observers = [];
  });

  it("mounts a group once it nears the view, and keeps it", async () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        watched = new Set<Element>();
        constructor(public callback: IntersectionObserverCallback) {
          observers.push(this);
        }

        observe(el: Element) {
          this.watched.add(el);
        }

        unobserve(el: Element) {
          this.watched.delete(el);
        }

        disconnect() {
          this.watched.clear();
        }
      },
    );
    let lazy!: ReturnType<typeof useLazyMount>;
    const wrapper = mount(
      defineComponent({
        setup() {
          lazy = useLazyMount();
          return () =>
            h(
              "div",
              ["a", "b", "c"].map((key) =>
                h(
                  "section",
                  { key, id: key, ref: lazy.observe(key) },
                  lazy.has(key) ? `${key} rows` : "",
                ),
              ),
            );
        },
      }),
    );
    await nextTick();
    const io = observers[0]!;
    expect(io.watched.size).toBe(3);
    const b = wrapper.find("#b").element;
    io.callback(
      [{ target: b, isIntersecting: true } as unknown as IntersectionObserverEntry],
      io as unknown as IntersectionObserver,
    );
    await nextTick();
    expect(wrapper.find("#b").text()).toBe("b rows");
    expect(wrapper.find("#a").text()).toBe("");
    // Watched no more: it stays.
    expect(io.watched.has(b)).toBe(false);
    lazy.mount("c");
    await nextTick();
    expect(wrapper.find("#c").text()).toBe("c rows");
    lazy.reset();
    await nextTick();
    expect(wrapper.find("#b").text()).toBe("");
    wrapper.unmount();
  });

  it("watches within the box that scrolls, though its ref comes after those of the groups", async () => {
    const roots: unknown[] = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(_callback: IntersectionObserverCallback, init: IntersectionObserverInit) {
          roots.push(init.root);
        }

        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const wrapper = mount(
      defineComponent({
        setup() {
          const box = ref<HTMLElement>();
          const lazy = useLazyMount({ root: box });
          return () =>
            h(
              "div",
              { ref: box, id: "box" },
              ["a", "b"].map((key) => h("section", { key, ref: lazy.observe(key) })),
            );
        },
      }),
    );
    await nextTick();
    expect(roots).toEqual([wrapper.find("#box").element]);
    wrapper.unmount();
  });

  it("mounts everything where nothing can watch", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    let lazy!: ReturnType<typeof useLazyMount>;
    const wrapper = mount(
      defineComponent({
        setup() {
          lazy = useLazyMount();
          return () => h("section", { ref: lazy.observe("a") }, lazy.has("a") ? "rows" : "");
        },
      }),
    );
    await nextTick();
    expect(wrapper.text()).toBe("rows");
    wrapper.unmount();
  });
});

function list(options: { fallback?: (lost: string) => string } = {}) {
  const keys = ref(["a", "b", "c", "d", "e"]);
  const scrolled: number[] = [];
  let cursor!: ReturnType<typeof useListCursor>;
  const wrapper = mount(
    defineComponent({
      setup() {
        cursor = useListCursor({
          keys: () => keys.value,
          idOf: (key) => `row-${key}`,
          scrollTo: (index) => scrolled.push(index),
          page: () => 2,
          ...options,
        });
        return () =>
          h(
            "div",
            {
              tabindex: 0,
              role: "listbox",
              "aria-activedescendant": cursor.activeDescendant.value,
              onKeydown: cursor.onKeydown,
            },
            keys.value.map((key) => h("div", { key, id: `row-${key}`, role: "option" }, key)),
          );
      },
    }),
    { attachTo: document.body },
  );
  const press = (key: string) =>
    wrapper.element.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  return { wrapper, keys, scrolled, cursor: () => cursor, press };
}

describe("uselistcursor", () => {
  it("moves with the keys, scrolls the row in, and names it once it is drawn", async () => {
    const { wrapper, scrolled, cursor, press } = list();
    press("ArrowDown");
    expect(cursor().active.value).toBe("a");
    press("ArrowDown");
    press("PageDown");
    expect(cursor().active.value).toBe("d");
    press("End");
    press("ArrowDown");
    expect(cursor().active.value).toBe("e");
    expect(scrolled).toEqual([0, 1, 3, 4, 4]);
    await settle();
    expect(wrapper.attributes("aria-activedescendant")).toBe("row-e");
    press("Home");
    press("PageUp");
    expect(cursor().active.value).toBe("a");
    wrapper.unmount();
  });

  it("goes on from where its row was when the row leaves", async () => {
    const { wrapper, keys, cursor } = list();
    cursor().moveToKey("c");
    keys.value = ["a", "b", "d", "e"];
    await nextTick();
    expect(cursor().active.value).toBe("d");
    await settle();
    expect(wrapper.attributes("aria-activedescendant")).toBe("row-d");
    wrapper.unmount();
  });

  it("goes on from the row it was handed to when that one leaves too", async () => {
    const { wrapper, keys, cursor } = list({ fallback: () => "a" });
    cursor().moveToKey("e");
    keys.value = ["a", "b", "c", "d"];
    await nextTick();
    expect(cursor().active.value).toBe("a");
    keys.value = ["b", "c", "d"];
    await nextTick();
    expect(cursor().active.value).toBe("b");
    wrapper.unmount();
  });
});
