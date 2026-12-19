// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { accentFor, judge, needs, parse } from '../bin/color.mjs'

const tokens = readFileSync(path.join(fileURLToPath(new URL('../', import.meta.url)), 'src/styles/tokens.css'), 'utf8')

/** The accents of the presets, by name and scheme. */
function presets() {
  const out = new Map<string, { dark?: string, light?: string }>()
  for (const match of tokens.matchAll(/([^{}]+)\{\s*--accent: ([^;]+);\s*\}/g)) {
    const name = match[1]!.match(/data-accent='([a-z]+)'/)?.[1]
    if (!name) {
      continue
    }
    const entry = out.get(name) ?? {}
    entry[match[1]!.includes('light') ? 'light' : 'dark'] = match[2]!.trim()
    out.set(name, entry)
  }
  return out
}

describe('accent', () => {
  it('has presets that read in both schemes: text on them, and them on the page', () => {
    const all = presets()
    expect([...all.keys()]).toEqual(['blue', 'violet', 'teal', 'green', 'orange', 'rose'])
    for (const [name, schemes] of all) {
      for (const scheme of ['dark', 'light'] as const) {
        const color = parse(schemes[scheme]!)
        expect(color, `${name} ${scheme}`).toBeDefined()
        const score = judge(color!, scheme)
        expect(score.text, `text on ${name} in ${scheme}`).toBeGreaterThanOrEqual(needs.text)
        expect(score.mark, `${name} on the page in ${scheme}`).toBeGreaterThanOrEqual(needs.mark)
      }
    }
  })

  it('makes an accent for each scheme from any colour, that reads in both', () => {
    for (const seed of ['#ff0000', '#ffd400', '#00e5ff', '#1a1a80', '#7c3aed', '#888888', '#10b981']) {
      const made = accentFor(parse(seed)!)
      for (const scheme of ['dark', 'light'] as const) {
        const score = judge(made[scheme], scheme)
        expect(score.text, `${seed} ${scheme}`).toBeGreaterThanOrEqual(needs.text)
        expect(score.mark, `${seed} ${scheme}`).toBeGreaterThanOrEqual(needs.mark)
      }
    }
  })

  it('draws what goes with the accent from it, in the stylesheet', () => {
    for (const token of ['--accent-hover', '--focus', '--focus-ring', '--selection']) {
      expect(tokens).toMatch(new RegExp(String.raw`${token}: [^;]*var\(--accent\)`))
    }
    expect(tokens).toMatch(/--accent-contrast: oklch\(from var\(--accent\)/)
  })
})
