// The search of the site, apart from its dialog: what can be found, and in what
// order. The matching is the library's own (matchScore). The entries come from the manifest and the
// Markdown at build time (markdown.ts, `virtual:search`).
import { matchParts, matchScore } from "@roku-ui/vue";
import { aliases } from "./aliases";

export type SearchKind = "guide" | "component" | "prop" | "class" | "token" | "composable" | "text";

export interface SearchEntry {
  kind: SearchKind;
  /** What it is called, as it is written in code: `RDialog`, `.btn--primary`, `--fill`, `close-label`. */
  name: string;
  /** What it belongs to: the component of a prop, the page of a section. */
  in?: string;
  /** One line on what it is for. */
  note: string;
  /** The page, with the #hash of the place on it. */
  to: string;
  /** Running text, found with less weight than a name. */
  text?: string;
}

export interface SearchResult extends SearchEntry {
  score: number;
  /** The line to show: the note, or the piece of the text that matched. */
  line: string;
}

export type SearchFilter = "all" | "guides" | "components" | "classes" | "tokens" | "composables";

/** What a filter lets through. Props go with their components. */
export const filters: ReadonlyArray<{
  value: SearchFilter;
  label: string;
  kinds?: readonly SearchKind[];
}> = [
  { value: "all", label: "All" },
  { value: "guides", label: "Guides", kinds: ["guide", "text"] },
  { value: "components", label: "Components", kinds: ["component", "prop"] },
  { value: "classes", label: "Classes", kinds: ["class"] },
  { value: "tokens", label: "Tokens", kinds: ["token"] },
  { value: "composables", label: "Composables", kinds: ["composable"] },
];

/** Between two that match as well, the one more likely meant. */
const weight: Record<SearchKind, number> = {
  component: 9,
  guide: 8,
  composable: 7,
  class: 5,
  token: 4,
  prop: 2,
  text: 0,
};

/** Where a word of the query is first found in a text, or -1. */
function hitAt(text: string, query: string): number {
  const parts = matchParts(text, query);
  const first = parts.findIndex((part) => part.hit);
  return first === 1 ? parts[0]!.text.length : first;
}

/** The piece of a text around the place `at`. */
function excerpt(text: string, at: number): string {
  if (at < 40) {
    return text.slice(0, 160);
  }
  const from = text.indexOf(" ", at - 40) + 1;
  return `…${text.slice(from, from + 160)}`;
}

export function createSearch(entries: readonly SearchEntry[]) {
  const items = entries.map((entry) => ({
    entry,
    fields: {
      // The R of a component is left out: `dialog` is its name in full.
      name: entry.name.replace(/^R(?=[A-Z])/, ""),
      // A section may be titled like a page ("Setup"): the other words are for the page.
      keywords: entry.in ? [] : [entry.name, ...(aliases[entry.name] ?? [])],
      in: entry.in,
      text: `${entry.note} ${entry.text ?? ""}`,
    },
  }));

  /**
   * What matches every word of the query, best first. A query that starts
   * with a dot looks among the classes only, one that starts with `--` among
   * the tokens.
   */
  return function search(query: string, filter: SearchFilter = "all"): SearchResult[] {
    const first = query.trimStart();
    const written = first.startsWith("--") ? "token" : first.startsWith(".") ? "class" : undefined;
    const kinds = filters.find((entry) => entry.value === filter)?.kinds;
    const results: SearchResult[] = [];
    for (const { entry, fields } of items) {
      const { kind, note, text } = entry;
      if ((kinds && !kinds.includes(kind)) || (written && kind !== written)) {
        continue;
      }
      const score = matchScore(query, fields);
      if (score === 0) {
        continue;
      }
      const at = text && hitAt(note, query) === -1 ? hitAt(text, query) : -1;
      results.push({
        ...entry,
        score: score + weight[kind],
        line: text && (at !== -1 || !note) ? excerpt(text, at) : note,
      });
    }
    // As good as each other: the shorter name is the plainer one.
    return results.sort((a, b) => b.score - a.score || a.name.length - b.name.length).slice(0, 40);
  };
}
