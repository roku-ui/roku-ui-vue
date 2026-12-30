// @vitest-environment node
import type { SearchEntry, SearchFilter } from "../../../site/search";
import process from "node:process";
import { beforeAll, describe, expect, it } from "vitest";
import { aliases } from "../../../site/aliases";
import { markdown } from "../../../site/markdown";
import { pages } from "../../../site/nav";
import { createSearch } from "../../../site/search";
import manifest from "../manifest.json";

let entries: SearchEntry[] = [];
let search: ReturnType<typeof createSearch>;

beforeAll(async () => {
  const plugin: any = await markdown({ root: process.cwd(), pages });
  entries = JSON.parse(plugin.load("\0virtual:search").replace("export default ", ""));
  search = createSearch(entries);
});

/** The first few names a query finds. */
function names(query: string, count = 3, filter?: SearchFilter): string[] {
  return search(query, filter)
    .slice(0, count)
    .map((result) => result.name);
}

describe("the search of the site", () => {
  it.each([
    // By name, also with a wrong letter: the ways to write it are matchScore's, in match.test.ts
    ["RDialog", "RDialog"],
    ["dialog", "RDialog"],
    ["segmentd", "RSegmented"],
    // By what it was called before, or is called elsewhere
    ["Btn", "RButton"],
    ["modal", "RDialog"],
    ["drawer", "RDialog"],
    ["TreeList", "RTree"],
    ["otp", "RPinField"],
    // In Chinese
    ["弹窗", "RDialog"],
    ["日期", "RDatePicker"],
    ["表格", ".table"],
    // A class, a token, a composable
    [".btn--primary", ".btn--primary"],
    ["--fill-hover", "--fill-hover"],
    ["usetoast", "useToast"],
  ])("%s finds %s", (query, name) => {
    expect(names(query)).toContain(name);
  });

  it("finds a prop by its component and its name", () => {
    const [first] = search("dialog placement");
    expect(first).toMatchObject({
      kind: "prop",
      name: "placement",
      in: "RDialog",
      to: "/components/RDialog#props",
    });
  });

  it("answers the name of a component with the component, not with its props", () => {
    expect(names("date")).toEqual(expect.arrayContaining(["RDatePicker", "RCalendar"]));
    expect(search("date").filter((result) => result.name === "wide")).toEqual([]);
  });

  it("finds running text, and shows the piece that matched", () => {
    const result = search("utility framework").find((item) => item.kind === "text");
    expect(result).toBeDefined();
    const inText = search("screen reader", "guides").find((item) => item.kind === "text")!;
    expect(inText.line.toLowerCase()).toContain("screen");
  });

  it("keeps to the filter, and a dot or two dashes to their kind", () => {
    expect(new Set(search("button", "classes").map((result) => result.kind))).toEqual(
      new Set(["class"]),
    );
    expect(new Set(search("--text").map((result) => result.kind))).toEqual(new Set(["token"]));
    expect(new Set(search(".menu").map((result) => result.kind))).toEqual(new Set(["class"]));
    expect(search("   ")).toEqual([]);
    expect(search("zzzzqqq")).toEqual([]);
  });

  it("leads to places that exist", () => {
    const paths = new Set(pages.map((page) => page.to));
    for (const entry of entries) {
      expect(paths, entry.name).toContain(entry.to.split("#")[0]);
      expect(entry.to.endsWith("#"), `${entry.name} has no anchor`).toBe(false);
    }
  });

  it("has other words only for what exists, and for every component", () => {
    const known = new Set(entries.map((entry) => entry.name));
    expect(Object.keys(aliases).filter((name) => !known.has(name))).toEqual([]);
    expect(
      manifest.components.map((component) => component.name).filter((name) => !aliases[name]),
    ).toEqual([]);
  });
});

describe("the sidebar of the site", () => {
  it("has every component, once", () => {
    const shown = pages
      .filter((page) => page.to.startsWith("/components/"))
      .map((page) => page.label);
    expect([...shown].sort()).toEqual(
      manifest.components.map((component) => component.name).sort(),
    );
  });
});
