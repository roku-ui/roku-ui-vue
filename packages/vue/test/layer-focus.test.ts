// Layers over layers, and layers that go: with the transitions of an app, so
// what closes is still on the page for a moment.
import type { Component, VNode } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, ref } from "vue";
import {
  RConfirmHost,
  RDialog,
  RHoverCard,
  RMenuHost,
  RMultiSelect,
  RPopover,
  RSelect,
  RSidebar,
  useConfirm,
  useMenu,
  useSidebar,
} from "../src";

const mounted: Array<{ unmount: () => void }> = [];

function show(render: () => VNode | VNode[]) {
  const wrapper = mount(defineComponent({ setup: () => render }), {
    attachTo: document.body,
    global: { stubs: { transition: false } },
  });
  mounted.push(wrapper);
  return wrapper;
}

function get<T extends HTMLElement = HTMLElement>(selector: string): T {
  const el = document.body.querySelector<T>(selector);
  if (!el) {
    throw new Error(`Nothing matches ${selector}`);
  }
  return el;
}

/** Press the mouse, with what a browser does after: the focus goes to what was pressed, or nowhere. */
async function pressMouse(target: HTMLElement): Promise<void> {
  target.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  await flushPromises();
  const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  await flushPromises();
  if (!event.defaultPrevented) {
    const next = target.closest<HTMLElement>("button, input, [tabindex]");
    if (next) {
      next.focus();
    } else {
      (document.activeElement as HTMLElement | null)?.blur();
    }
  }
}

function opener(id: string, onClick: () => void): VNode {
  return h("button", { id, onClick }, id);
}

async function press(selector: string): Promise<void> {
  const button = get<HTMLButtonElement>(selector);
  button.focus();
  button.click();
  await flushPromises();
}

afterEach(async () => {
  useConfirm().cancel();
  for (const wrapper of mounted.splice(0)) {
    wrapper.unmount();
  }
  await flushPromises();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("the focus when a layer closes", () => {
  it.each([
    ["dialog", RDialog as Component, { title: "Edit" }],
    ["popover", RPopover as Component, { label: "Edit" }],
  ])("goes back when an open %s is taken off the page", async (_name, component, props) => {
    const open = ref(false);
    show(() => [
      opener("opener", () => (open.value = true)),
      open.value
        ? h(component, { open: true, ...props }, { default: () => h("input"), trigger: () => null })
        : h("i"),
    ]);
    await press("#opener");
    expect(document.activeElement?.tagName).toBe("INPUT");
    open.value = false;
    await flushPromises();
    expect(document.activeElement).toBe(get("#opener"));
  });

  it("leaves a focus alone that went elsewhere before the layer was taken off", async () => {
    const open = ref(false);
    show(() => [
      opener("opener", () => (open.value = true)),
      h("input", { id: "other" }),
      open.value ? h(RDialog, { open: true, title: "Edit" }, () => h("input")) : h("i"),
    ]);
    await press("#opener");
    get("#other").focus();
    open.value = false;
    await flushPromises();
    expect(document.activeElement).toBe(get("#other"));
  });

  it("goes back past a dialog that closes together with the question over it", async () => {
    const open = ref(false);
    show(() => [
      opener("opener", () => (open.value = true)),
      h(
        RDialog,
        { title: "Edit", open: open.value, "onUpdate:open": (on: boolean) => (open.value = on) },
        () =>
          opener("discard", async () => {
            if (await useConfirm().confirm({ title: "Discard?" })) {
              open.value = false;
            }
          }),
      ),
      h(RConfirmHost, { confirmLabel: "Yes", cancelLabel: "No" }),
    ]);
    await press("#opener");
    await press("#discard");
    await press("[role=alertdialog] .btn--primary");
    expect(open.value).toBe(false);
    expect(document.activeElement).toBe(get("#opener"));
  });

  it("goes back past a dialog that another one took the place of", async () => {
    const step = ref(0);
    const dialog = (at: number): VNode =>
      h(
        RDialog,
        { title: `Step ${at}`, open: step.value === at, "onUpdate:open": () => (step.value = 0) },
        () => opener(`next-${at}`, () => (step.value = at === 1 ? 2 : 0)),
      );
    show(() => [opener("opener", () => (step.value = 1)), dialog(2), dialog(1)]);
    await press("#opener");
    await press("#next-1");
    expect(document.activeElement).toBe(get("#next-2"));
    await press("#next-2");
    expect(document.activeElement).toBe(get("#opener"));
  });

  it("goes back after a press on the scrim of a dialog", async () => {
    const open = ref(false);
    show(() => [
      opener("opener", () => (open.value = true)),
      h(
        RDialog,
        { title: "Edit", open: open.value, "onUpdate:open": (on: boolean) => (open.value = on) },
        () => h("input"),
      ),
    ]);
    await press("#opener");
    await pressMouse(get(".overlay-backdrop"));
    expect(open.value).toBe(false);
    expect(document.activeElement).toBe(get("#opener"));
  });

  it("stays in a dialog that a press on the scrim does not close", async () => {
    show(() => h(RDialog, { title: "Saving", open: true, dismissible: false }, () => h("input")));
    await flushPromises();
    await pressMouse(get(".overlay-backdrop"));
    expect(document.activeElement).toBe(get(".dialog input"));
  });

  it("goes back after a press on the scrim of the sidebar's drawer", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({
      matches: false,
      media,
      addEventListener() {},
      removeEventListener() {},
    }));
    const open = ref(false);
    show(() => [
      opener("opener", () => (open.value = true)),
      h(
        RSidebar,
        { label: "Nav", open: open.value, "onUpdate:open": (on: boolean) => (open.value = on) },
        () => h("a", { href: "#a" }, "A"),
      ),
    ]);
    await press("#opener");
    await pressMouse(get(".shell__scrim"));
    expect(open.value).toBe(false);
    expect(document.activeElement).toBe(get("#opener"));
  });
});

describe("a dialog on its way out", () => {
  it("says only once that it was closed", async () => {
    const open = ref(true);
    const onClose = vi.fn();
    show(() =>
      h(RDialog, {
        title: "Edit",
        closeLabel: "Close",
        open: open.value,
        "onUpdate:open": (on: boolean) => (open.value = on),
        onClose,
      }),
    );
    await flushPromises();
    const button = get<HTMLButtonElement>(".dialog [aria-label=Close]");
    button.click();
    await flushPromises();
    expect(button.isConnected).toBe(true);
    button.click();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("a popover with a layer over it", () => {
  function popover(content: () => VNode) {
    show(() =>
      h(
        RPopover as Component,
        { label: "Filters" },
        {
          trigger: ({ toggle }: { toggle: () => void }) => opener("opener", toggle),
          default: content,
        },
      ),
    );
  }

  it("stays when an option of a select in it is pressed", async () => {
    const value = ref<string | null>("a");
    popover(() =>
      h(RSelect<string>, {
        label: "Kind",
        options: ["a", "b"].map((name) => ({ value: name, label: name })),
        modelValue: value.value,
        "onUpdate:modelValue": (next: string | null) => (value.value = next),
      }),
    );
    await press("#opener");
    await press(".popover button");
    const option = [...document.querySelectorAll<HTMLElement>("[role=option]")][1]!;
    option.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    option.click();
    await flushPromises();
    expect(value.value).toBe("b");
    expect(document.querySelector(".popover:not(.menu-leave-active)")).not.toBeNull();
    // A press on the page still closes it.
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await flushPromises();
    expect(document.querySelector(".popover:not(.menu-leave-active)")).toBeNull();
  });

  it("stays when a dialog opened from it is pressed", async () => {
    const open = ref(false);
    popover(() =>
      h("div", [
        opener("more", () => (open.value = true)),
        h(RDialog, { title: "More", open: open.value }, () => h("input", { id: "field" })),
      ]),
    );
    await press("#opener");
    await press("#more");
    await pressMouse(get("#field"));
    expect(document.querySelector(".popover:not(.menu-leave-active)")).not.toBeNull();
    expect(document.querySelector("#field")).not.toBeNull();
  });
});

describe("a question asked right after another", () => {
  it("starts where it would alone: a destructive one on cancel, a prompt in its field", async () => {
    show(() => h(RConfirmHost, { confirmLabel: "Yes", cancelLabel: "No" }));
    const { confirm, prompt } = useConfirm();
    void confirm({ title: "Delete it?" }).then((yes) => {
      if (yes) {
        void confirm({ title: "And its files?", danger: true });
      }
    });
    await flushPromises();
    await press(".dialog .btn--primary");
    expect(get(".dialog__title").textContent!.trim()).toBe("And its files?");
    expect(document.activeElement?.textContent?.trim()).toBe("No");
    void prompt({ title: "Rename", label: "Name" });
    await flushPromises();
    expect(document.activeElement).toBe(get(".dialog input"));
  });
});

describe("a confirm whose work is under way", () => {
  it("keeps the focus on the button that was pressed", async () => {
    let finish!: () => void;
    show(() => h(RConfirmHost, { confirmLabel: "Yes", cancelLabel: "No" }));
    const action = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const answer = useConfirm().confirm({ title: "Delete?", action });
    await flushPromises();
    const yes = get<HTMLButtonElement>(".btn--primary");
    await press(".btn--primary");
    // A browser takes the focus from a button that is disabled.
    expect([yes.disabled, yes.getAttribute("aria-disabled")]).toEqual([false, "true"]);
    yes.click();
    get(".btn--ghost").click();
    await flushPromises();
    expect(action).toHaveBeenCalledTimes(1);
    finish();
    expect(await answer).toBe(true);
  });
});

describe("a hover card open from the start", () => {
  it("closes at Escape", async () => {
    const open = ref(true);
    show(() =>
      h(
        RHoverCard,
        { open: open.value, "onUpdate:open": (value: boolean) => (open.value = value) },
        { default: () => "name", card: () => "more" },
      ),
    );
    await flushPromises();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(open.value).toBe(false);
  });
});

describe("the drawer of a sidebar that goes away", () => {
  it("is closed for the next one", async () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
    const shell = show(() => h(RSidebar, { label: "Navigation" }, () => h("a", { href: "#" })));
    useSidebar().show();
    await flushPromises();
    expect(document.querySelector(".is-open")).not.toBeNull();
    shell.unmount();
    expect(useSidebar().open.value).toBe(false);
    vi.unstubAllGlobals();
  });
});

describe("a menu under a button", () => {
  it("closes when the button is pressed again, and moves to another button", async () => {
    const { openFromAnchor, close, request } = useMenu();
    const items = [{ id: "a", label: "A" }];
    const open = (event: MouseEvent) => openFromAnchor(event.currentTarget as HTMLElement, items);
    show(() => [
      h("button", { id: "one", onClick: open }),
      h("button", { id: "two", onClick: open }),
      h(RMenuHost),
    ]);
    const pressOn = async (selector: string) => {
      await pressMouse(get(selector));
      get(selector).click();
      await flushPromises();
    };
    await pressOn("#one");
    expect(request.value).not.toBeNull();
    await pressOn("#one");
    expect(request.value).toBeNull();
    await pressOn("#one");
    await pressOn("#two");
    expect(request.value).not.toBeNull();
    close();
  });

  it("closes at a press elsewhere on the element whose key opened it", async () => {
    const { openFromEvent, request } = useMenu();
    show(() => [
      h("div", {
        id: "row",
        tabindex: 0,
        onKeydown: (event: KeyboardEvent) => openFromEvent(event, [{ id: "a", label: "A" }]),
      }),
      h(RMenuHost),
    ]);
    get("#row").dispatchEvent(new KeyboardEvent("keydown", { key: "ContextMenu", bubbles: true }));
    await flushPromises();
    expect(request.value).not.toBeNull();
    await pressMouse(get("#row"));
    expect(request.value).toBeNull();
  });
});

describe("a multi-select", () => {
  it("is not closed by the Space that ticks an option, and closes at a press on its button", async () => {
    show(() =>
      h(RMultiSelect, {
        modelValue: [],
        label: "Pick",
        options: [{ value: "a", label: "A" }],
      } as never),
    );
    await press("button");
    const button = get("button");
    button.dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }),
    );
    const up = new KeyboardEvent("keyup", { key: " ", bubbles: true, cancelable: true });
    button.dispatchEvent(up);
    expect(up.defaultPrevented).toBe(true);
    const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    button.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    button.click();
    await flushPromises();
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });
});
