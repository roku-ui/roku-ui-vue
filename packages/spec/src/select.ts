import type { Driver } from "./driver";
import type { Page } from "./page";
import { describe, expect, it, vi } from "vitest";
import { all, find, get, texts } from "./page";

const sorts = [
  { value: "recent", label: "Recently added" },
  { value: "title", label: "Title", disabled: true },
  { value: "plays", label: "Play count", note: "high to low", description: "Most played first" },
];

const currencies = [
  { value: "usd", label: "US dollar", keywords: ["USD"] },
  { value: "eur", label: "Euro", keywords: ["EUR"] },
  { value: "jpy", label: "Yen", keywords: ["JPY"], group: "Asia" },
  { value: "krw", label: "Won", keywords: ["KRW"], group: "Asia" },
];

const isOpen = (): boolean => find("[role=listbox]") !== null;
const active = (): number =>
  all("[role=option]").findIndex((option) => option.classList.contains("is-active"));

export function describeSelect(page: Page, driver: Driver): void {
  const sort = (value: string | null, props = {}) =>
    page.field("Select", value, { label: "Sort by", options: sorts, ...props });

  describe("select", () => {
    it("is a combobox button with the label of the current value", async () => {
      const view = await sort("plays", { placeholder: "Any order" });
      const trigger = get("button");
      expect(trigger.getAttribute("role")).toBe("combobox");
      expect(trigger.getAttribute("aria-label")).toBe("Sort by");
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(trigger.textContent!.trim()).toBe("Play count");
      expect(isOpen()).toBe(false);
      await view.set({ value: null });
      expect(trigger.textContent!.trim()).toBe("Any order");
    });

    it("maps size, wide and set to classes", async () => {
      await sort("plays", { size: "lg", wide: true, set: true, icon: "i-sort" });
      expect([...get("button").classList].sort()).toEqual([
        "is-set",
        "select-trigger",
        "select-trigger--field",
        "select-trigger--lg",
      ]);
      expect(get(".anchor").classList.contains("anchor--wide")).toBe(true);
      expect([...get("button").firstElementChild!.classList].sort()).toEqual([
        "i-sort",
        "select-trigger__icon",
      ]);
    });

    it("gives its attributes and listeners to the button", async () => {
      const onClick = vi.fn();
      await sort("plays", { id: "sort", "data-test": "sort", "aria-invalid": "true", onClick });
      const trigger = get("button");
      expect([trigger.id, trigger.dataset.test, trigger.getAttribute("aria-invalid")]).toEqual([
        "sort",
        "sort",
        "true",
      ]);
      await page.click(trigger);
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(isOpen()).toBe(true);
    });

    it("opens a list in the body, with the chosen option marked", async () => {
      const onOpen = vi.fn();
      await sort("plays", { onOpen });
      await page.click(get("button"));
      const list = get("[role=listbox]");
      expect(onOpen).toHaveBeenCalledTimes(1);
      expect(driver.hasOpenLayer()).toBe(true);
      expect(get(".anchor").contains(list)).toBe(false);
      expect(get("button").getAttribute("aria-controls")).toBe(list.id);
      expect(get("button").getAttribute("aria-expanded")).toBe("true");
      expect(get("button").getAttribute("aria-activedescendant")).toBe(all("[role=option]")[2]!.id);
      expect(all("[role=option]").map((option) => option.getAttribute("aria-selected"))).toEqual([
        "false",
        "false",
        "true",
      ]);
      expect(all("[role=option]")[1]!.getAttribute("aria-disabled")).toBe("true");
      expect(active()).toBe(2);
      expect(texts(".menu__description")).toEqual(["Most played first"]);
      expect(texts(".menu__note")).toEqual(["high to low"]);
      expect(find(".select-list input")).toBeNull();
    });

    it("chooses with the keyboard, skipping disabled options", async () => {
      const view = await sort("recent");
      const trigger = get("button");
      await page.key(trigger, "ArrowDown");
      expect(active()).toBe(0);
      await page.key(trigger, "ArrowDown");
      expect(active()).toBe(2);
      await page.key(trigger, "ArrowDown");
      expect(active()).toBe(0);
      await page.key(trigger, "End");
      expect(active()).toBe(2);
      expect(await page.key(trigger, "Enter")).toBe(true);
      expect(view.given).toEqual(["plays"]);
      expect(isOpen()).toBe(false);
      expect(trigger.textContent!.trim()).toBe("Play count");
    });

    it("goes to the option a letter starts", async () => {
      await sort("recent");
      await page.click(get("button"));
      await page.key(get("button"), "p");
      expect(active()).toBe(2);
      // One that cannot be chosen is not gone to.
      await page.key(get("button"), "t");
      expect(active()).toBe(2);
    });

    it("chooses on click and ignores a disabled option", async () => {
      const view = await sort("recent");
      await page.click(get("button"));
      await page.click(all("[role=option]")[1]!);
      expect(view.given).toEqual([]);
      await page.point(all("[role=option]")[2]!, "pointermove");
      expect(active()).toBe(2);
      await page.click(all("[role=option]")[2]!);
      expect(view.given).toEqual(["plays"]);
      expect(isOpen()).toBe(false);
    });

    it("closes on esc, which goes no further, and on tab", async () => {
      const view = await sort("recent");
      const beyond = vi.fn();
      document.addEventListener("keydown", beyond);
      await page.click(get("button"));
      await page.key(get("button"), "Escape");
      expect(isOpen()).toBe(false);
      expect(beyond).not.toHaveBeenCalled();
      await page.click(get("button"));
      expect(await page.key(get("button"), "Tab")).toBe(false);
      expect(isOpen()).toBe(false);
      expect(view.given).toEqual([]);
      document.removeEventListener("keydown", beyond);
    });

    it("closes on a press outside, not on one in the list", async () => {
      await sort("recent");
      await page.click(get("button"));
      await page.point(get("[role=listbox]"), "pointerdown");
      expect(isOpen()).toBe(true);
      await page.point(document.body, "pointerdown");
      expect(isOpen()).toBe(false);
      expect(driver.hasOpenLayer()).toBe(false);
    });

    it("closes when the focus goes elsewhere", async () => {
      await sort("recent");
      const other = document.createElement("input");
      document.body.append(other);
      await driver.act(() => get("button").focus());
      await page.click(get("button"));
      await driver.act(() => other.focus());
      expect(isOpen()).toBe(false);
      expect(document.activeElement).toBe(other);
    });

    it("does not open while disabled", async () => {
      await sort("recent", { disabled: true });
      expect(get<HTMLButtonElement>("button").disabled).toBe(true);
      await page.key(get("button"), "ArrowDown");
      expect(isOpen()).toBe(false);
    });

    it("narrows the list from a field that takes the focus and the keys", async () => {
      const view = await page.field("Select", "eur", {
        options: currencies,
        label: "Currency",
        searchLabel: "Search currencies",
        emptyLabel: "No match",
      });
      const trigger = get("button");
      await page.click(trigger);
      const input = get<HTMLInputElement>(".select-list input");
      expect(document.activeElement).toBe(input);
      expect(input.getAttribute("aria-label")).toBe("Search currencies");
      expect(input.getAttribute("aria-activedescendant")).toBe(all("[role=option]")[1]!.id);
      expect(trigger.hasAttribute("aria-activedescendant")).toBe(false);

      await page.type(input, "zzz");
      expect(get(".select-list__empty").textContent!.trim()).toBe("No match");
      expect(input.hasAttribute("aria-activedescendant")).toBe(false);
      await page.key(input, "Enter");
      expect(view.given).toEqual([]);
      await page.type(input, "asia");
      expect(texts(".menu__label")).toEqual(["Yen", "Won"]);
      expect(active()).toBe(0);
      // Space is typed, not a choice.
      expect(await page.key(input, " ")).toBe(false);

      // Esc empties the field first, back on the chosen option.
      await page.key(input, "Escape");
      expect(input.value).toBe("");
      expect(input.getAttribute("aria-activedescendant")).toBe(all("[role=option]")[1]!.id);

      await page.type(input, "krw");
      await page.key(input, "Enter");
      expect(view.given).toEqual(["krw"]);
      expect(isOpen()).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });

    it("leaves the keys to an input method while a word is composed", async () => {
      const view = await page.field("Select", "eur", {
        options: currencies,
        searchLabel: "Search",
      });
      await page.click(get("button"));
      const input = get<HTMLInputElement>(".select-list input");
      await driver.act(() =>
        input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })),
      );
      await page.key(input, "Enter");
      expect(view.given).toEqual([]);
      expect(isOpen()).toBe(true);
    });

    it("puts one heading over each run of options naming the same group", async () => {
      await page.field("Select", "eur", { options: currencies });
      await page.click(get("button"));
      const [heading, ...others] = all(".menu__group");
      expect(others).toEqual([]);
      expect(heading!.textContent!.trim()).toBe("Asia");
      expect(all("[role=option]").map((option) => option.getAttribute("aria-describedby"))).toEqual(
        [null, null, heading!.id, heading!.id],
      );
    });

    it("shows that options are on their way, and highlights the ones that arrive", async () => {
      const view = await page.field("Select", "eur", { options: [], loading: true });
      await page.click(get("button"));
      expect(get("[role=listbox]").getAttribute("aria-busy")).toBe("true");
      expect(find(".select-list .spinner")).not.toBeNull();
      await view.set({ options: currencies, loading: false });
      expect(find(".select-list .spinner")).toBeNull();
      expect(active()).toBe(1);
    });

    it("keeps the highlight on its option when others come before it or leave", async () => {
      const view = await page.field("Select", "usd", { options: currencies });
      await page.click(get("button"));
      await page.key(get("button"), "ArrowDown");
      expect(active()).toBe(1);
      await view.set({ options: [{ value: "gbp", label: "Pound" }, ...currencies] });
      expect(active()).toBe(2);
      // As many as before, in another order.
      await view.set({ options: [...currencies, { value: "gbp", label: "Pound" }] });
      expect(active()).toBe(1);
      await page.key(get("button"), "Enter");
      expect(view.given).toEqual(["eur"]);
    });

    it("highlights the chosen option again when the highlighted one is gone", async () => {
      const view = await page.field("Select", "eur", { options: currencies });
      await page.click(get("button"));
      await page.key(get("button"), "End");
      expect(active()).toBe(3);
      await view.set({ options: currencies.slice(0, 2) });
      expect(active()).toBe(1);
      expect(get("button").getAttribute("aria-activedescendant")).toBe(all("[role=option]")[1]!.id);
    });

    it("closes when it is disabled while open", async () => {
      const view = await sort("recent");
      await page.click(get("button"));
      await view.set({ disabled: true });
      expect(isOpen()).toBe(false);
      await view.set({ disabled: false });
      expect(isOpen()).toBe(false);
    });

    it("takes the focus when it opens, where a press does not give it to a button", async () => {
      // As in Safari: `click()` moves no focus either.
      await sort("recent");
      await page.click(get("button"));
      expect(document.activeElement).toBe(get("button"));
    });

    it("leaves nothing behind when it goes away open", async () => {
      const view = await sort("recent");
      await page.click(get("button"));
      await view.unmount();
      expect(isOpen()).toBe(false);
      expect(driver.hasOpenLayer()).toBe(false);
    });

    it("closes at a press on its button where a press takes the focus from everything", async () => {
      // Safari, and Firefox on a Mac: a pressed button gets no focus, and what had it loses it.
      const pressButton = async () => {
        const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
        await driver.act(() => void get("button").dispatchEvent(down));
        if (!down.defaultPrevented) {
          await driver.act(() => (document.activeElement as HTMLElement | null)?.blur());
        }
        await page.click(get("button"));
      };
      for (const props of [{}, { searchLabel: "Search" }]) {
        const view = await sort("plays", props);
        await pressButton();
        expect(isOpen()).toBe(true);
        await pressButton();
        expect(isOpen()).toBe(false);
        await view.unmount();
      }
    });

    it("keeps the button from being pressed by the Space that chose", async () => {
      // Firefox presses a button when Space is let go, whatever became of the key going down.
      const letGo = async (): Promise<boolean> => {
        const up = new KeyboardEvent("keyup", { key: " ", bubbles: true, cancelable: true });
        await driver.act(() => void get("button").dispatchEvent(up));
        return !up.defaultPrevented;
      };
      await sort("plays");
      get("button").focus();
      expect(await letGo()).toBe(true);
      await page.click(get("button"));
      await page.key(get("button"), " ");
      expect(isOpen()).toBe(false);
      expect(await letGo()).toBe(false);
      expect(await letGo()).toBe(true);
    });
  });
}
