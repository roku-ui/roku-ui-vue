import { describe, expect, it } from "vitest";
import { matchParts, matchScore } from "../src";

function score(query: string, name: string): number {
  return matchScore(query, { name });
}

describe("matchscore", () => {
  it.each([
    ["date picker", "DatePicker"],
    ["date-picker", "Date picker"],
    ["picker", "DatePicker"],
    ["dp", "DatePicker"],
    ["dlg", "Dialog"],
    ["dailog", "Dialog"],
    ["dialg", "Dialog"],
    ["dialogg", "Dialog"],
    ["dialig", "Dialog"],
    ["设置", "打开设置"],
  ])("%s finds %s", (query, name) => {
    expect(score(query, name)).toBeGreaterThan(0);
  });

  it.each([
    ["dielig", "Dialog"],
    ["table", "Dialog"],
    ["dialog table", "Dialog"],
    ["", "Dialog"],
    ["  ", "Dialog"],
    ["a", "Dialog"],
    ["!", "Dialog"],
  ])("%s does not find %s", (query, name) => {
    expect(score(query, name)).toBe(0);
  });

  it("puts the name before its start, that before a word, and text last", () => {
    const scores = [
      score("date", "Date"),
      score("date", "DatePicker"),
      score("date", "Pick a date"),
      score("date", "Update"),
      matchScore("date", { name: "Calendar", text: "The date shown" }),
    ];
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(new Set(scores).size).toBe(scores.length);
  });

  it("finds by keywords, and narrows by what a thing belongs to", () => {
    expect(matchScore("弹窗", { name: "Dialog", keywords: ["弹窗"] })).toBe(90);
    expect(matchScore("dialog size", { name: "size", in: "Dialog" })).toBeGreaterThan(0);
    expect(matchScore("dialog", { name: "size", in: "Dialog" })).toBe(0);
  });
});

describe("matchparts", () => {
  it("marks what was found, taking the query as text", () => {
    expect(matchParts("a.btn and btn", ".btn")).toEqual([
      { text: "a", hit: false },
      { text: ".btn", hit: true },
      { text: " and btn", hit: false },
    ]);
    expect(matchParts("Plain", " ")).toEqual([{ text: "Plain", hit: false }]);
  });
});
