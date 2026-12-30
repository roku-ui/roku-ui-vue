import type { Driver } from "./driver";
import type { Page } from "./page";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { all, find, get, texts } from "./page";

export function describeToast(page: Page, driver: Driver): void {
  /** The ids shown in a test, dismissed after it: the toasts are the page's. */
  const shown = new Set<number>();

  async function show(options: Parameters<Driver["toaster"]["show"]>[0]): Promise<number> {
    let id = 0;
    await driver.act(() => {
      id = driver.toaster.show(options);
    });
    shown.add(id);
    return id;
  }

  describe("toast host", () => {
    // Before the page is cleared, and with whatever timers the test left.
    afterEach(async () => {
      await driver.act(() => {
        for (const id of shown) {
          driver.toaster.dismiss(id);
        }
      });
      shown.clear();
    });

    it("is a live region in the body, there before any toast", async () => {
      await page.mount("ToastHost", { position: "bottom" });
      const host = get(".toast-host");
      expect(
        host.parentElement === document.body || host.parentElement?.parentElement === document.body,
      ).toBe(true);
      expect([
        host.getAttribute("role"),
        host.getAttribute("aria-live"),
        host.getAttribute("aria-atomic"),
      ]).toEqual(["status", "polite", "false"]);
      expect(host.classList.contains("toast-host--bottom")).toBe(true);
      expect(all(".toast")).toEqual([]);
    });

    it("shows a message and removes it after its duration", async () => {
      vi.useFakeTimers();
      await page.mount("ToastHost");
      await show("Saved");
      expect(texts(".toast")).toEqual(["Saved"]);
      await page.wait(1799);
      expect(texts(".toast")).toEqual(["Saved"]);
      await page.wait(1);
      expect(texts(".toast")).toEqual([]);
    });

    it("replaces a toast with the same key and shows at most three", async () => {
      vi.useFakeTimers();
      await page.mount("ToastHost");
      const first = await show({ message: "Volume 40%", key: "volume" });
      const element = get(".toast");
      expect(await show({ message: "Volume 60%", key: "volume" })).toBe(first);
      expect(texts(".toast")).toEqual(["Volume 60%"]);
      expect(get(".toast")).toBe(element);
      for (const message of ["One", "Two", "Three"]) {
        await show(message);
      }
      expect(texts(".toast")).toEqual(["One", "Two", "Three"]);
    });

    it("runs its action once, and goes on a press", async () => {
      const onSelect = vi.fn();
      await page.mount("ToastHost");
      await show({
        message: "Deleted",
        description: "notes.md",
        tone: "danger",
        icon: "i-trash",
        action: { label: "Undo", onSelect },
      });
      const toast = get(".toast");
      expect([...toast.classList]).toEqual(
        expect.arrayContaining(["toast", "toast--danger", "toast--tall"]),
      );
      expect(toast.getAttribute("role")).toBe("alert");
      expect(find(".toast__icon.i-trash")).not.toBeNull();
      expect(texts(".toast__description")).toEqual(["notes.md"]);
      await page.click(get(".toast__action"));
      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(all(".toast")).toEqual([]);
      await show("Saved");
      await page.click(get(".toast"));
      expect(all(".toast")).toEqual([]);
    });

    it("holds them all while one is read", async () => {
      vi.useFakeTimers();
      await page.mount("ToastHost");
      const id = await show("One");
      await show("Two");
      await page.point(get(".toast"), "pointerover");
      await page.point(get(".toast"), "pointerenter", 0, { bubbles: false });
      await page.wait(10_000);
      expect(texts(".toast")).toEqual(["One", "Two"]);
      // It goes without the pointer leaving it.
      await driver.act(() => driver.toaster.dismiss(id));
      await page.wait(1800);
      expect(texts(".toast")).toEqual([]);
    });

    describe("on its way out", () => {
      let style: HTMLStyleElement;
      beforeEach(() => {
        style = document.createElement("style");
        style.textContent = ".toast { transition-duration: 150ms }";
        document.head.append(style);
      });
      afterEach(() => style.remove());

      it("does not run its action again", async () => {
        const onSelect = vi.fn();
        await page.mount("ToastHost");
        await show({ message: "Deleted", action: { label: "Undo", onSelect } });
        const action = get(".toast__action");
        await page.click(action);
        expect(action.isConnected).toBe(true);
        await page.click(action);
        expect(onSelect).toHaveBeenCalledTimes(1);
      });

      it("does not keep the others when the pointer comes to it", async () => {
        vi.useFakeTimers();
        await page.mount("ToastHost");
        const id = await show("One");
        const leaving = get(".toast");
        await driver.act(() => driver.toaster.dismiss(id));
        expect(leaving.isConnected).toBe(true);
        await page.point(leaving, "pointerover");
        await page.point(leaving, "pointerenter", 0, { bubbles: false });
        await show("Two");
        await page.wait(1800);
        expect(texts(".toast")).toEqual([]);
      });
    });

    it("stays while it has the focus, also when the pointer leaves it", async () => {
      vi.useFakeTimers();
      await page.mount("ToastHost");
      await show({ message: "Deleted", action: { label: "Undo", onSelect: () => {} } });
      await driver.act(() => get(".toast__action").focus());
      await page.point(get(".toast"), "pointerover");
      await page.point(get(".toast"), "pointerenter", 0, { bubbles: false });
      await page.point(get(".toast"), "pointerout");
      await page.point(get(".toast"), "pointerleave", 0, { bubbles: false });
      await page.wait(10_000);
      expect(texts(".toast__message")).toEqual(["Deleted"]);
      await driver.act(() => get(".toast__action").blur());
      await page.wait(6000);
      expect(texts(".toast")).toEqual([]);
    });

    it("stays while loading, until the same key replaces it", async () => {
      vi.useFakeTimers();
      await page.mount("ToastHost");
      await show({ message: "Uploading", loading: true, key: "up" });
      await page.wait(100_000);
      expect(find(".toast .spinner")).not.toBeNull();
      await show({ message: "Uploaded", key: "up" });
      expect(find(".toast .spinner")).toBeNull();
      await page.wait(1800);
      expect(all(".toast")).toEqual([]);
    });

    it("stays while the pointer is on it, also when the focus leaves it", async () => {
      vi.useFakeTimers();
      await page.mount("ToastHost");
      await show({ message: "Deleted", action: { label: "Undo", onSelect: () => {} } });
      await page.point(get(".toast"), "pointerover");
      await page.point(get(".toast"), "pointerenter", 0, { bubbles: false });
      await driver.act(() => get(".toast__action").focus());
      await driver.act(() => get(".toast__action").blur());
      await page.wait(10_000);
      expect(texts(".toast__message")).toEqual(["Deleted"]);
      await page.point(get(".toast"), "pointerout");
      await page.point(get(".toast"), "pointerleave", 0, { bubbles: false });
      await page.wait(6000);
      expect(texts(".toast")).toEqual([]);
    });

    it("lets them go when it is taken off the page while one is read", async () => {
      vi.useFakeTimers();
      const host = await page.mount("ToastHost");
      await show("One");
      await page.point(get(".toast"), "pointerover");
      await page.point(get(".toast"), "pointerenter", 0, { bubbles: false });
      await host.unmount();
      await page.mount("ToastHost");
      await page.wait(1800);
      expect(texts(".toast")).toEqual([]);
    });
  });
}
