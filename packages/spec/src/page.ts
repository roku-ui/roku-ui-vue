// The page as a test sees it: what is drawn, and what a person does to it.
import type { MockInstance } from "vitest";
import type { ComponentName, Driver, Props, View } from "./driver";
import { afterEach, beforeEach, expect, vi } from "vitest";

/** Everything that matches. What is on its way out counts as gone: it is only there to be seen leaving. */
export function all<T extends HTMLElement = HTMLElement>(selector: string): T[] {
  return [...document.body.querySelectorAll<T>(selector)].filter(
    (el) => !el.closest('[class*="-leave-active"]'),
  );
}

export function find<T extends HTMLElement = HTMLElement>(selector: string): T | null {
  return all<T>(selector)[0] ?? null;
}

export function get<T extends HTMLElement = HTMLElement>(selector: string): T {
  const el = find<T>(selector);
  if (!el) {
    throw new Error(`Nothing matches ${selector} in ${document.body.innerHTML}`);
  }
  return el;
}

export function texts(selector: string): string[] {
  return all(selector).map((el) => el.textContent!.trim());
}

/** A component in the page. */
export interface Mounted {
  /** Change props, from the parent. */
  set: (props: Props) => Promise<void>;
  unmount: () => Promise<void>;
}

/** A component whose parent holds its value, and what it told the parent. */
export interface Field extends Mounted {
  value: () => unknown;
  /** The values given out, in order. */
  given: unknown[];
  committed: unknown[];
}

export function usePage(driver: Driver) {
  const views: View[] = [];
  let warn: MockInstance<typeof console.warn>;
  let error: MockInstance<typeof console.error>;

  beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    error = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(async () => {
    await unmount(views.splice(0));
    vi.useRealTimers();
    vi.unstubAllGlobals();
    const said = [...warn.mock.calls, ...error.mock.calls];
    warn.mockRestore();
    error.mockRestore();
    document.body.innerHTML = "";
    // What a framework complains about is a mistake in the package.
    expect(said).toEqual([]);
    expect(driver.hasOpenLayer()).toBe(false);
  });

  function unmount(gone: View[]): Promise<void> {
    return driver.act(() => {
      for (const view of gone) {
        view.unmount();
      }
    });
  }

  function handle(view: View): Mounted {
    views.push(view);
    return {
      set: (next) => driver.act(() => view.set(next)),
      unmount: () => unmount(views.splice(views.indexOf(view), 1)),
    };
  }

  async function mount(
    component: ComponentName,
    props: Props = {},
    text?: string,
  ): Promise<Mounted> {
    let view!: View;
    await driver.act(() => {
      view = driver.mount(component, props, text);
    });
    return handle(view);
  }

  /** `accept` is what the parent makes of a value it is told. */
  async function field(
    component: ComponentName,
    value: unknown,
    props: Props = {},
    accept: (value: any) => unknown = (next) => next,
  ): Promise<Field> {
    let held = value;
    const given: unknown[] = [];
    const committed: unknown[] = [];
    // Not `mount`: the answer to a value is given while it is told, not after.
    let view!: View;
    await driver.act(() => {
      view = driver.mount(component, {
        label: "Field",
        value,
        onValueChange(next: unknown) {
          given.push(next);
          held = accept(next);
          view.set({ value: held });
        },
        ...(component === "Slider" && { onValueCommit: (next: unknown) => committed.push(next) }),
        ...props,
      });
    });
    return {
      ...handle(view),
      value: () => held,
      given,
      committed,
      set: (next) =>
        driver.act(() => {
          if ("value" in next) {
            held = next.value;
          }
          view.set(next);
        }),
    };
  }

  /** The warnings so far, which are then no longer held against the test. */
  function warnings(): string[] {
    return warn.mock.calls.splice(0).map((call) => String(call[0]));
  }

  /** Press a key. Whether it was taken: what the browser does with it is prevented. */
  async function key(
    target: Element,
    name: string,
    init: KeyboardEventInit = {},
  ): Promise<boolean> {
    const event = new KeyboardEvent("keydown", {
      key: name,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    await driver.act(() => target.dispatchEvent(event));
    return event.defaultPrevented;
  }

  function point(
    target: EventTarget,
    type: string,
    clientX = 0,
    init: PointerEventInit = {},
  ): Promise<void> {
    return driver.act(() =>
      target.dispatchEvent(
        new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, ...init }),
      ),
    );
  }

  const click = (target: HTMLElement): Promise<void> => driver.act(() => target.click());

  /** Type a text in place of what a field holds. */
  function type(input: HTMLInputElement, text: string): Promise<void> {
    return driver.act(() => {
      // Past the setter a framework puts on the element to know what it wrote itself.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  /** Let time go by, with fake timers. */
  const wait = (time: number): Promise<void> => driver.act(() => vi.advanceTimersByTime(time));

  return { mount, field, warnings, key, point, click, type, wait };
}

export type Page = ReturnType<typeof usePage>;
