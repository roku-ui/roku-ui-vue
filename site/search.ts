// The search of the site, apart from its dialog: what can be found, and how a
// query is matched against it. The entries come from the manifest and the
// Markdown at build time (markdown.ts, `virtual:search`).
import { aliases } from './aliases'

export type SearchKind = 'guide' | 'component' | 'prop' | 'class' | 'token' | 'composable' | 'text'

export interface SearchEntry {
  kind: SearchKind
  /** What it is called, as it is written in code: `RDialog`, `.btn--primary`, `--fill`, `close-label`. */
  name: string
  /** What it belongs to: the component of a prop, the page of a section. */
  in?: string
  /** One line on what it is for. */
  note: string
  /** The page, with the #hash of the place on it. */
  to: string
  /** Running text, found with less weight than a name. */
  text?: string
}

export interface SearchResult extends SearchEntry {
  score: number
  /** The line to show: the note, or the piece of the text that matched. */
  line: string
}

export type SearchFilter = 'all' | 'guides' | 'components' | 'classes' | 'tokens' | 'composables'

/** What a filter lets through. Props go with their components. */
export const filters: ReadonlyArray<{ value: SearchFilter, label: string, kinds?: readonly SearchKind[] }> = [
  { value: 'all', label: 'All' },
  { value: 'guides', label: 'Guides', kinds: ['guide', 'text'] },
  { value: 'components', label: 'Components', kinds: ['component', 'prop'] },
  { value: 'classes', label: 'Classes', kinds: ['class'] },
  { value: 'tokens', label: 'Tokens', kinds: ['token'] },
  { value: 'composables', label: 'Composables', kinds: ['composable'] },
]

/** Between two that match as well, the one more likely meant. */
const weight: Record<SearchKind, number> = { component: 9, guide: 8, composable: 7, class: 5, token: 4, prop: 2, text: 0 }

/** `RDatePicker`, `date-picker` and `datePicker` are one name: `datepicker`. */
function plain(name: string): string {
  return name.replace(/^(?:\.|--)/, '').replace(/^R(?=[A-Z])/, '').replaceAll(/[^\p{L}\p{N}]/gu, '').toLowerCase()
}

/** The words of a name: `RDatePicker` is `date`, `picker`. */
function words(name: string): string[] {
  return name.replace(/^R(?=[A-Z])/, '').replaceAll(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
}

/** Whether the letters of `term` come in order in `name`, from its first letter on: `dlg` in `dialog`. */
function abbreviates(term: string, name: string): boolean {
  if (term.length < 2 || term[0] !== name[0]) {
    return false
  }
  let at = 0
  for (const letter of name) {
    if (letter === term[at]) {
      at++
    }
  }
  return at === term.length
}

/** Whether at most one wrong, missing, extra or swapped letter keeps them apart. */
export function nearly(a: string, b: string): boolean {
  let start = 0
  while (start < a.length && a[start] === b[start]) {
    start++
  }
  const restA = a.slice(start)
  const restB = b.slice(start)
  return restA.slice(1) === restB.slice(1)
    || restA === restB.slice(1)
    || restA.slice(1) === restB
    || (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
}

function scoreName(term: string, name: string, parts: string[]): number {
  if (name === term) {
    return 100
  }
  if (name.startsWith(term)) {
    return 80
  }
  if (parts.some(part => part.startsWith(term))) {
    return 62
  }
  if (term.length > 1 && name.includes(term)) {
    return 45
  }
  // The first letters of the words: `dp` for `date picker`.
  if (parts.length > 1 && term.length > 1 && parts.map(part => part[0]).join('').startsWith(term)) {
    return 42
  }
  if (term.length > 3 && (nearly(term, name) || parts.some(part => nearly(term, part)))) {
    return 34
  }
  return term.length < 6 && abbreviates(term, name) ? 26 : 0
}

interface Prepared {
  entry: SearchEntry
  name: string
  words: string[]
  parent: string
  aliases: string[]
  note: string
  text: string
}

function prepare(entry: SearchEntry): Prepared {
  return {
    entry,
    name: plain(entry.name),
    words: words(entry.name),
    parent: plain(entry.in ?? ''),
    // A section may be titled like a page ("Setup"): the other words are for the page.
    aliases: entry.in ? [] : (aliases[entry.name] ?? []),
    note: entry.note.toLowerCase(),
    text: (entry.text ?? '').toLowerCase(),
  }
}

/** What a word scores that finds only what the thing belongs to. */
const byParent = 30

function scoreTerm(written: string, item: Prepared): number {
  const term = plain(written)
  let best = term ? scoreName(term, item.name, item.words) : 0
  if (item.aliases.includes(written)) {
    best = Math.max(best, 90)
  }
  else if (written.length > 1 && item.aliases.some(alias => alias.startsWith(written))) {
    best = Math.max(best, 55)
  }
  if (best > 0) {
    return best
  }
  if (term && item.parent && (item.parent.startsWith(term) || (term.length > 2 && item.parent.includes(term)))) {
    return byParent
  }
  if (written.length > 1 && item.note.includes(written)) {
    return 16
  }
  return written.length > 1 && item.text.includes(written) ? 10 : 0
}

/** The words of a query, as they are compared. */
function split(query: string): string[] {
  return query.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean)
}

/** The piece of a text around the first term found in it. */
function excerpt(text: string, terms: string[]): string {
  const lower = text.toLowerCase()
  const at = Math.min(...terms.map(term => lower.indexOf(term)).filter(index => index !== -1))
  if (!Number.isFinite(at) || at < 40) {
    return text.slice(0, 160)
  }
  const from = text.indexOf(' ', at - 40) + 1
  return `…${text.slice(from, from + 160)}`
}

export function createSearch(entries: readonly SearchEntry[]) {
  const items = entries.map(entry => prepare(entry))

  /**
   * What matches every word of the query, best first. A query that starts
   * with a dot looks among the classes only, one that starts with `--` among
   * the tokens.
   */
  return function search(query: string, filter: SearchFilter = 'all', limit = 40): SearchResult[] {
    const terms = split(query)
    if (terms.length === 0) {
      return []
    }
    const first = terms[0]!
    const written = first.startsWith('--') ? 'token' : (first.startsWith('.') ? 'class' : undefined)
    const kinds = filters.find(entry => entry.value === filter)?.kinds
    const results: SearchResult[] = []
    for (const item of items) {
      const { kind, note, text } = item.entry
      if ((kinds && !kinds.includes(kind)) || (written && kind !== written)) {
        continue
      }
      const scores = terms.map(term => scoreTerm(term, item))
      // The name of a component alone asks for the component, not for each of its props.
      if (scores.includes(0) || scores.every(score => score === byParent)) {
        continue
      }
      const byText = !!text && !terms.some(term => item.note.includes(term)) && (!note || terms.some(term => item.text.includes(term)))
      results.push({
        ...item.entry,
        score: scores.reduce((sum, score) => sum + score, 0) / terms.length + weight[kind],
        line: byText ? excerpt(text, terms) : note,
      })
    }
    // As good as each other: the shorter name is the plainer one.
    return results.sort((a, b) => b.score - a.score || a.name.length - b.name.length).slice(0, limit)
  }
}

/** A text cut where a word of the query is found, to mark it. */
export function marked(text: string, query: string): Array<{ text: string, hit: boolean }> {
  const terms = split(query).map(term => term.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`))
  if (terms.length === 0) {
    return [{ text, hit: false }]
  }
  return text.split(new RegExp(`(${terms.join('|')})`, 'gi'))
    .map((piece, index) => ({ text: piece, hit: index % 2 === 1 }))
    .filter(piece => piece.text)
}
