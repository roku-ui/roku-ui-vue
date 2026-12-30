import type { Page } from "./page";
import { describe, expect, it, vi } from "vitest";
import { find, get } from "./page";

export function describeButton(page: Page): void {
  describe("button", () => {
    it("is a .btn around its text, secondary unless told otherwise", async () => {
      await page.mount("Button", {}, "Save");
      const button = get("button");
      expect(button.getAttribute("type")).toBe("button");
      expect([...button.classList]).toEqual(["btn"]);
      expect(button.textContent).toBe("Save");
      expect(button.hasAttribute("aria-label")).toBe(false);
    });

    it("maps variant, size and wide to classes, with the icon before the text", async () => {
      await page.mount(
        "Button",
        { variant: "danger", size: "sm", wide: true, icon: "i-trash", type: "submit" },
        "Delete",
      );
      const button = get("button");
      expect([...button.classList].sort()).toEqual(["btn", "btn--danger", "btn--sm", "btn--wide"]);
      expect(button.getAttribute("type")).toBe("submit");
      expect(button.firstElementChild).toBe(get(".i-trash"));
      expect(get(".i-trash").getAttribute("aria-hidden")).toBe("true");
    });

    it("without text is a square icon button named by its label", async () => {
      await page.mount("Button", {
        icon: "i-play",
        label: "Play",
        variant: "secondary",
        size: "lg",
        round: true,
      });
      const button = get("button");
      expect([...button.classList].sort()).toEqual([
        "icon-btn",
        "icon-btn--filled",
        "icon-btn--lg",
        "icon-btn--round",
      ]);
      expect(button.getAttribute("aria-label")).toBe("Play");
      expect(button.hasAttribute("title")).toBe(false);
    });

    it("says so when nothing names it", async () => {
      await page.mount("Button", { icon: "i-play" });
      expect(page.warnings().join("\n")).toContain("needs a `label`");
    });

    it("is a toggle only when pressed is given", async () => {
      const view = await page.mount("Button", { icon: "i-shuffle", label: "Shuffle" });
      expect(get("button").hasAttribute("aria-pressed")).toBe(false);
      await view.set({ pressed: false });
      expect(get("button").getAttribute("aria-pressed")).toBe("false");
      await view.set({ pressed: true });
      expect(get("button").getAttribute("aria-pressed")).toBe("true");
    });

    it("shows a spinner in place of the icon and cannot be pressed while loading", async () => {
      const onClick = vi.fn();
      const view = await page.mount("Button", { icon: "i-save", loading: true, onClick });
      page.warnings();
      const button = get<HTMLButtonElement>("button");
      expect(find(".spinner")).not.toBeNull();
      expect(find(".i-save")).toBeNull();
      expect(button.getAttribute("aria-busy")).toBe("true");
      expect(button.disabled).toBe(true);
      await view.set({ loading: false });
      expect(find(".spinner")).toBeNull();
      expect(find(".i-save")).not.toBeNull();
      expect(button.hasAttribute("aria-busy")).toBe(false);
      await page.click(button);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("copies, shows a tick for a moment, and reports a refusal", async () => {
      vi.useFakeTimers();
      const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue();
      vi.stubGlobal("navigator", { clipboard: { writeText } });
      const onCopied = vi.fn();
      await page.mount("Button", {
        copy: () => "pnpm build",
        label: "Copy",
        copiedLabel: "Copied",
        onCopied,
      });
      const button = get("button");
      await page.click(button);
      await page.wait(0);
      expect(onCopied.mock.calls).toEqual([[true]]);
      expect(writeText).toHaveBeenCalledWith("pnpm build");
      expect(find(".ri-check")).not.toBeNull();
      expect(button.getAttribute("aria-label")).toBe("Copied");
      await page.wait(1600);
      expect(find(".ri-copy")).not.toBeNull();
      expect(button.getAttribute("aria-label")).toBe("Copy");

      writeText.mockRejectedValueOnce(new Error("denied"));
      await page.click(button);
      await page.wait(0);
      expect(onCopied.mock.calls).toEqual([[true], [false]]);
      expect(find(".ri-copy")).not.toBeNull();
    });

    it("shows its label as a tooltip after the pointer has rested, and follows it", async () => {
      vi.useFakeTimers();
      const view = await page.mount("Button", { icon: "i-refresh", label: "Refresh" });
      const button = get("button");
      await page.point(button, "pointerenter");
      expect(find(".tooltip:not([hidden])")).toBeNull();
      await page.wait(600);
      expect(get(".tooltip").textContent).toBe("Refresh");
      // It only repeats the name.
      expect(button.hasAttribute("aria-describedby")).toBe(false);
      await view.set({ label: "Reload" });
      expect(get(".tooltip").textContent).toBe("Reload");
      await view.unmount();
      expect(find(".tooltip:not([hidden])")).toBeNull();
    });
  });
}
