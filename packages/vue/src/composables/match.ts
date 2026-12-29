export interface MatchFields {
  /** What it is called. `date picker`, `DatePicker` and `date-picker` are one name. */
  name: string;
  /** Other words for it, each found as a whole or from its start: an abbreviation, its name in another language. */
  keywords?: readonly string[];
  /** What it belongs to: the album of a track, the component of a prop. It narrows a query (`dialog size`), and finds nothing on its own. */
  in?: string;
  /** Running text about it, found last. */
  text?: string;
}

/** A name without what people leave out of it: case, spaces, dashes, dots. */
function plain(name: string): string {
  return name
    .normalize("NFKC")
    .replaceAll(/[^\p{L}\p{N}]/gu, "")
    .toLowerCase();
}

/** `DatePicker` and `date-picker` are `date`, `picker`. */
function words(name: string): string[] {
  return name
    .normalize("NFKC")
    .replaceAll(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** The words of a query. */
function terms(query: string): string[] {
  return query.normalize("NFKC").toLowerCase().split(/\s+/).filter(Boolean);
}

/** Whether the letters of `term` come in order in `name`, from its first letter on: `dlg` in `dialog`. */
function abbreviates(term: string, name: string): boolean {
  if (term[0] !== name[0]) {
    return false;
  }
  let at = 0;
  for (const letter of name) {
    if (letter === term[at]) {
      at++;
    }
  }
  return at === term.length;
}

/** Whether at most one wrong, missing, extra or swapped letter keeps them apart. */
function nearly(a: string, b: string): boolean {
  let start = 0;
  while (start < a.length && a[start] === b[start]) {
    start++;
  }
  const restA = a.slice(start);
  const restB = b.slice(start);
  return (
    restA.slice(1) === restB.slice(1) ||
    restA === restB.slice(1) ||
    restA.slice(1) === restB ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

function scoreName(term: string, name: string, parts: string[]): number {
  if (name === term) {
    return 100;
  }
  if (name.startsWith(term)) {
    return 80;
  }
  if (parts.some((part) => part.startsWith(term))) {
    return 62;
  }
  // One letter, or one short word, is somewhere in nearly everything: from here on it takes two.
  if (term.length < 2) {
    return 0;
  }
  if (name.includes(term)) {
    return 45;
  }
  if (
    parts.length > 1 &&
    parts
      .map((part) => part[0])
      .join("")
      .startsWith(term)
  ) {
    return 42;
  }
  if (term.length > 3 && (nearly(term, name) || parts.some((part) => nearly(term, part)))) {
    return 34;
  }
  return term.length < 6 && abbreviates(term, name) ? 26 : 0;
}

function scoreKeywords(term: string, keywords: readonly string[]): number {
  let best = 0;
  for (const keyword of keywords) {
    const lower = keyword.toLowerCase();
    if (lower === term) {
      return 90;
    }
    if (term.length > 1 && lower.startsWith(term)) {
      best = 55;
    }
  }
  return best;
}

/**
 * How well a thing matches what was typed, from 0, not at all, to 100, its
 * name. Every word of the query has to be found. A name is found however it is
 * written, from the start of any of its words, by their first letters (`dp`
 * for "Date picker"), shortened (`dlg`), and with one letter wrong. Sort by it
 * for a search of your own; <RCommand> does, unless told not to.
 */
export function matchScore(query: string, fields: MatchFields): number {
  const asked = terms(query);
  if (asked.length === 0) {
    return 0;
  }
  const name = plain(fields.name);
  const parts = words(fields.name);
  const parent = plain(fields.in ?? "");
  const text = fields.text?.toLowerCase() ?? "";
  let sum = 0;
  let own = false;
  for (const term of asked) {
    const bare = plain(term);
    let score = Math.max(
      bare ? scoreName(bare, name, parts) : 0,
      scoreKeywords(term, fields.keywords ?? []),
    );
    if (score > 0) {
      own = true;
    } else if (bare.length > 1 && parent.includes(bare)) {
      score = 30;
    } else if (term.length > 1 && text.includes(term)) {
      score = 12;
      own = true;
    } else {
      return 0;
    }
    sum += score;
  }
  return own ? sum / asked.length : 0;
}

/**
 * A text cut where a word of the query is found, for showing what matched:
 * draw each piece, the ones that `hit` in a `<mark>`. The text is compared as
 * written: what `matchScore` found by an abbreviation has nothing to mark.
 */
export function matchParts(text: string, query: string): Array<{ text: string; hit: boolean }> {
  const asked = terms(query).map((term) => term.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`));
  if (asked.length === 0) {
    return [{ text, hit: false }];
  }
  return text
    .split(new RegExp(`(${asked.join("|")})`, "gi"))
    .map((piece, index) => ({ text: piece, hit: index % 2 === 1 }))
    .filter((piece) => piece.text);
}
