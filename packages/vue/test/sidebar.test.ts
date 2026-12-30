import type { VNode } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { hasOpenLayer, RButton, RSidebar, useMediaQuery, useSidebar } from "../src";

/** A window whose width the test sets; matchMedia answers `(min-width: Npx)` from it. */
interface FakeQuery {
  query: string;
  listeners: Set<() => void>;
}

let width = 1024;
const queries: FakeQuery[] = [];

function matches(query: string): boolean {
  const min = query.match(/min-width:\s*(\d+)px/)?.[1];
  return min === undefined ? false : width >= Number(min);
}

function fakeMatchMedia(query: string) {
  const entry: FakeQuery = { query, listeners: new Set() };
  queries.push(entry);
  return {
    get matches() {
      return matches(query);
    },
    media: query,
    addEventListener: (_: string, listener: () => void) => entry.listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => entry.listeners.delete(listener),
  };
}

async function resize(to: number): Promise<void> {
  width = to;
  for (const entry of queries) {
    for (const listener of entry.listeners) {
      listener();
    }
  }
  await flushPromises();
}

const mounted: Array<{ unmount: () => void }> = [];

function renderNothing(): VNode {
  return h("div");
}

beforeEach(() => {
  width = 1024;
  vi.stubGlobal("matchMedia", fakeMatchMedia);
});

afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = "";
  useSidebar().close();
  queries.length = 0;
  vi.unstubAllGlobals();
});

function query<T extends HTMLElement = HTMLElement>(selector: string): T | null {
  return document.body.querySelector<T>(selector);
}

function key(target: Element, name: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key: name,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

function navigation(): VNode[] {
  return [
    h("a", { id: "library", href: "#library" }, "Library"),
    h("a", { id: "playlists", href: "#playlists", "aria-current": "page" }, "Playlists"),
    h("button", { id: "collapse", type: "button" }, "Collapse"),
  ];
}

/** A shell: the sidebar, and a page with the button that opens it. */
async function mountShell(
  props: Record<string, unknown> = {},
  content: (slot: { close: () => void }) => VNode[] = navigation,
) {
  const sidebar = useSidebar();
  function render(): VNode {
    return h("div", { class: "shell" }, [
      h(RSidebar, { label: "Navigation", closeLabel: "Close", ...props }, { default: content }),
      h("main", { class: "shell__panel" }, [
        h(RButton, {
          id: "menu",
          class: "shell__menu",
          icon: "i-jannchie-menu",
          label: "Menu",
          onClick: sidebar.show,
        }),
      ]),
    ]);
  }
  const wrapper = mount(defineComponent({ setup: () => render }), { attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  return wrapper;
}

async function openFromButton(): Promise<void> {
  const button = query<HTMLButtonElement>("#menu")!;
  button.focus();
  button.click();
  await flushPromises();
}

function side(): HTMLElement {
  return query("aside")!;
}

describe("sidebar on a wide screen", () => {
  it("is the column of the shell, named by its label", async () => {
    await mountShell({ class: "shell__side--rail" });
    const aside = side();
    expect(aside.parentElement!.classList.contains("shell")).toBe(true);
    expect(aside.classList.contains("shell__side")).toBe(true);
    expect(aside.classList.contains("shell__side--rail")).toBe(true);
    expect(aside.getAttribute("aria-label")).toBe("Navigation");
    expect(aside.hasAttribute("role")).toBe(false);
    expect(query("#library")).not.toBeNull();
    expect(query(".shell__scrim")).toBeNull();
    expect(query(".shell__close")).toBeNull();
  });

  it("opens no drawer", async () => {
    await mountShell();
    await openFromButton();
    expect(useSidebar().open.value).toBe(false);
    expect(side().classList.contains("is-open")).toBe(false);
    expect(query(".shell__scrim")).toBeNull();
    expect(hasOpenLayer()).toBe(false);
  });
});

describe("sidebar on a narrow screen", () => {
  beforeEach(() => {
    width = 400;
  });

  it("opens as a modal drawer from the button, the same element as the column", async () => {
    await mountShell();
    const aside = side();
    expect(aside.classList.contains("is-open")).toBe(false);
    await openFromButton();
    expect(side()).toBe(aside);
    expect(aside.classList.contains("is-open")).toBe(true);
    expect(aside.getAttribute("role")).toBe("dialog");
    expect(aside.getAttribute("aria-modal")).toBe("true");
    expect(aside.getAttribute("aria-label")).toBe("Navigation");
    expect(query(".shell__scrim")).not.toBeNull();
    expect(query(".shell__close")!.getAttribute("aria-label")).toBe("Close");
    expect(hasOpenLayer()).toBe(true);
  });

  it("moves focus to the current page, and back to the button on esc", async () => {
    await mountShell();
    await openFromButton();
    expect(document.activeElement).toBe(query("#playlists"));
    expect(key(side(), "Escape").defaultPrevented).toBe(true);
    await flushPromises();
    expect(useSidebar().open.value).toBe(false);
    expect(side().classList.contains("is-open")).toBe(false);
    expect(query(".shell__scrim")).toBeNull();
    expect(document.activeElement).toBe(query("#menu"));
    expect(hasOpenLayer()).toBe(false);
  });

  it("starts past the close button when no link is current", async () => {
    await mountShell({}, () => [h("a", { id: "first", href: "#first" }, "First")]);
    await openFromButton();
    expect(document.activeElement).toBe(query("#first"));
  });

  it("keeps tab inside", async () => {
    await mountShell();
    await openFromButton();
    const last = query("#collapse")!;
    last.focus();
    expect(key(last, "Tab").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(query(".shell__close"));
    expect(key(query(".shell__close")!, "Tab", { shiftKey: true }).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
  });

  it("closes on a press on the scrim and on the close button", async () => {
    await mountShell();
    await openFromButton();
    query(".shell__scrim")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await flushPromises();
    expect(useSidebar().open.value).toBe(false);
    await openFromButton();
    query<HTMLButtonElement>(".shell__close")!.click();
    await flushPromises();
    expect(useSidebar().open.value).toBe(false);
  });

  it("closes on a click on a link inside, not on a button", async () => {
    await mountShell();
    await openFromButton();
    query("#collapse")!.click();
    await flushPromises();
    expect(useSidebar().open.value).toBe(true);
    query("#library")!.click();
    await flushPromises();
    expect(useSidebar().open.value).toBe(false);
  });

  it("gives the slot a close for what is not a link", async () => {
    await mountShell({}, ({ close }) => [
      h("button", { id: "view", type: "button", onClick: close }, "Albums"),
    ]);
    await openFromButton();
    query("#view")!.click();
    await flushPromises();
    expect(useSidebar().open.value).toBe(false);
  });

  it("has no close button without a close label", async () => {
    await mountShell({ closeLabel: undefined });
    await openFromButton();
    expect(query(".shell__close")).toBeNull();
  });

  it("closes when the window grows past 768px, leaving no scrim or trap", async () => {
    await mountShell();
    await openFromButton();
    await resize(1024);
    expect(useSidebar().open.value).toBe(false);
    expect(side().classList.contains("is-open")).toBe(false);
    expect(side().hasAttribute("role")).toBe(false);
    expect(query(".shell__scrim")).toBeNull();
    expect(hasOpenLayer()).toBe(false);
    const link = query("#collapse")!;
    link.focus();
    expect(key(link, "Tab").defaultPrevented).toBe(false);
    expect(key(link, "Escape").defaultPrevented).toBe(false);
  });

  it("takes its state from v-model:open instead of the shared one", async () => {
    const open = ref(false);
    function render(): VNode {
      return h(
        RSidebar,
        {
          label: "Navigation",
          open: open.value,
          "onUpdate:open": (value: boolean) => (open.value = value),
        },
        { default: navigation },
      );
    }
    const wrapper = mount(defineComponent({ setup: () => render }), { attachTo: document.body });
    mounted.push(wrapper);
    useSidebar().show();
    await flushPromises();
    expect(side().classList.contains("is-open")).toBe(false);
    open.value = true;
    await flushPromises();
    expect(side().classList.contains("is-open")).toBe(true);
    key(side(), "Escape");
    await flushPromises();
    expect(open.value).toBe(false);
  });
});

describe("usemediaquery", () => {
  it("follows the window once mounted", async () => {
    let seen: Readonly<{ value: boolean }> | undefined;
    const wrapper = mount(
      defineComponent({
        setup() {
          seen = useMediaQuery("(min-width: 768px)");
          return renderNothing;
        },
      }),
    );
    mounted.push(wrapper);
    await nextTick();
    expect(seen!.value).toBe(true);
    await resize(500);
    expect(seen!.value).toBe(false);
  });

  it("is false without a matchmedia", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(useMediaQuery("(min-width: 768px)").value).toBe(false);
  });

  it("keeps a header and a footer, and scrolls what is between them", () => {
    const wrapper = mount(RSidebar, {
      props: { label: "Navigation" },
      slots: { header: "Name", default: "Links", footer: "Account" },
    });
    expect(wrapper.find("aside").classes()).toContain("shell__side--pinned");
    expect(
      [".shell__head", ".shell__scroll", ".shell__foot"].map((name) => wrapper.find(name).text()),
    ).toEqual(["Name", "Links", "Account"]);
    const plain = mount(RSidebar, { props: { label: "Navigation" }, slots: { default: "Links" } });
    expect(plain.find(".shell__scroll").exists()).toBe(false);
  });
});
