import { act, Activity } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { Button } from "../src";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("does not keep the tick of a copy through a time out of sight", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("navigator", { clipboard: { writeText: async () => {} } });
  const page = document.createElement("div");
  document.body.append(page);
  const root = createRoot(page);
  const draw = (mode: "visible" | "hidden") =>
    act(async () =>
      root.render(
        <Activity mode={mode}>
          <Button copy="text" label="Copy" copiedLabel="Copied" />
        </Activity>,
      ),
    );
  const name = () => page.querySelector("button")!.getAttribute("aria-label");
  await draw("visible");
  await act(async () => page.querySelector("button")!.click());
  expect(name()).toBe("Copied");
  await draw("hidden");
  await act(async () => vi.advanceTimersByTime(5000));
  await draw("visible");
  expect(name()).toBe("Copy");
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
