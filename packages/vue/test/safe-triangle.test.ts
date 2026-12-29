import { describe, expect, it } from "vitest";
import { isHeadingFor } from "../src/utils/safe-triangle";

const right = { left: 200, right: 400, top: 10, bottom: 210 };
const left = { left: 0, right: 100, top: 10, bottom: 210 };

describe("safe triangle", () => {
  it("holds the way to either corner of the near side", () => {
    expect(isHeadingFor(right, { x: 100, y: 20 }, { x: 150, y: 60 })).toBe(true);
    expect(isHeadingFor(right, { x: 100, y: 180 }, { x: 150, y: 110 })).toBe(true);
  });

  it("leaves out straight down, away, and beyond the corners", () => {
    expect(isHeadingFor(right, { x: 100, y: 20 }, { x: 100, y: 50 })).toBe(false);
    expect(isHeadingFor(right, { x: 100, y: 20 }, { x: 80, y: 30 })).toBe(false);
    expect(isHeadingFor(right, { x: 100, y: 20 }, { x: 150, y: 140 })).toBe(false);
  });

  it("works for a panel on the left", () => {
    expect(isHeadingFor(left, { x: 200, y: 20 }, { x: 150, y: 60 })).toBe(true);
    expect(isHeadingFor(left, { x: 200, y: 20 }, { x: 230, y: 30 })).toBe(false);
  });

  it("is over once the pointer started level with the panel", () => {
    expect(isHeadingFor(right, { x: 250, y: 5 }, { x: 250, y: 8 })).toBe(false);
  });
});
