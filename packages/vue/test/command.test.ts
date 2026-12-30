import type { VueWrapper } from "@vue/test-utils";
import type { CommandItem } from "../src";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";
import { hasOpenLayer, RCommand } from "../src";

const items: CommandItem[] = [
  { value: "tracks", label: "Tracks", group: "Pages", href: "/tracks" },
  { value: "off", label: "Trash", group: "Pages", disabled: true },
  { value: "settings", label: "Settings", group: "Pages", keywords: ["设置"] },
  { value: "new", label: "New playlist", group: "Actions", note: "Empty, to fill with tracks" },
];

let wrapper: VueWrapper<any>;
function make(props: Record<string, unknown> = {}): void {
  wrapper = mount(RCommand, {
    attachTo: document.body,
    props: {
      items,
      label: "Search",
      emptyLabel: "Nothing found",
      open: true,
      "onUpdate:open": (open: boolean) => wrapper.setProps({ open }),
      ...props,
    } as any,
  });
}
afterEach(() => wrapper.unmount());

const field = () => document.querySelector<HTMLInputElement>(".command__input")!;
const shown = () =>
  [...document.querySelectorAll(".command__item")].map(
    (el) => el.querySelector(".command__name")!.textContent,
  );
const current = () =>
  document
    .querySelector(`#${CSS.escape(field().getAttribute("aria-activedescendant") ?? "none")}`)
    ?.querySelector(".command__name")?.textContent;

async function type(text: string): Promise<void> {
  field().value = text;
  field().dispatchEvent(new Event("input", { bubbles: true }));
  await nextTick();
  await nextTick();
}
async function key(name: string, init: KeyboardEventInit = {}): Promise<void> {
  field().dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }),
  );
  await nextTick();
}

describe("rcommand", () => {
  it("opens with focus in the field and counts as a layer", async () => {
    make();
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(field());
    expect(hasOpenLayer()).toBe(true);
    expect(
      [...document.querySelectorAll(".command__group")].map((el) => el.textContent.trim()),
    ).toEqual(["Pages", "Actions"]);
  });

  it("finds by label, keyword and note, best first", async () => {
    make();
    await type("tracks");
    expect(shown()).toEqual(["Tracks", "New playlist"]);
    expect(document.querySelectorAll("mark")).toHaveLength(2);
    await type("设置");
    expect(shown()).toEqual(["Settings"]);
    await type("zzz");
    expect(document.querySelector(".command__empty")?.textContent.trim()).toBe("Nothing found");
  });

  it("moves by the arrow keys past what is disabled, and round the ends", async () => {
    make();
    await nextTick();
    expect(current()).toBe("Tracks");
    await key("ArrowDown");
    expect(current()).toBe("Settings");
    await key("ArrowUp");
    await key("ArrowUp");
    expect(current()).toBe("New playlist");
  });

  it("chooses with enter, and closes", async () => {
    make();
    await type("settings");
    await key("Enter");
    expect(wrapper.emitted("select")).toEqual([[items[2]]]);
    expect(wrapper.props("open")).toBe(false);
    expect(hasOpenLayer()).toBe(false);
  });

  it("leaves enter to an input method, and a press with ctrl to the browser", async () => {
    make();
    await nextTick();
    await key("Enter", { isComposing: true });
    const link = document.querySelector<HTMLAnchorElement>("a.command__item")!;
    const press = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
    link.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(false);
    expect(wrapper.emitted("select")).toBeUndefined();
    link.click();
    expect(wrapper.emitted("select")).toEqual([[items[0]]]);
  });

  it("does not go to a disabled page, in a new tab either", async () => {
    make({ items: [{ value: "off", label: "Trash", href: "/trash", disabled: true }] });
    await nextTick();
    // The browser follows a link whatever button it is pressed with.
    expect(document.querySelector(".command__item")!.hasAttribute("href")).toBe(false);
    document
      .querySelector(".command__item")!
      .dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }));
    expect(wrapper.emitted("select")).toBeUndefined();
  });

  it("closes on esc without choosing", async () => {
    make();
    await nextTick();
    await key("Escape");
    expect(wrapper.props("open")).toBe(false);
    expect(wrapper.emitted("select")).toBeUndefined();
  });

  it("shows the items as given when told not to filter", async () => {
    make({ filter: false, loading: true, items: [] });
    await type("zzz");
    expect(document.querySelector(".command__empty")).toBeNull();
    await wrapper.setProps({ loading: false, items: items.slice(2) } as any);
    await nextTick();
    expect(shown()).toEqual(["Settings", "New playlist"]);
    expect(current()).toBe("Settings");
  });
});
