// Loads the built package the way an app does: in Node, through the paths
// package.json exports. The tests run on the source, where Vite resolves
// everything; this catches what only the built files get wrong (an import Node
// refuses, a file missing from dist).
//
//   pnpm build && pnpm smoke
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createGenerator, presetWind4 } from 'unocss'

const root = new URL('../', import.meta.url)
const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'))

// Every exported path is a file that was built.
for (const [name, target] of Object.entries(pkg.exports)) {
  for (const file of typeof target === 'string' ? [target] : Object.values(target)) {
    assert.ok(existsSync(new URL(file, root)), `exports["${name}"] points at ${file}, which is not there`)
  }
}

// The components and composables load without a DOM.
const library = await import(new URL(pkg.exports['.'].import, root).href)
for (const name of ['RDialog', 'RComposer', 'useScheme', 'schemeScript', 'useToast']) {
  assert.ok(name in library, `${name} is not exported`)
}

// The preset draws an icon of each collection and a colour named after a token.
const { presetRoku } = await import(new URL(pkg.exports['./uno'].import, root).href)
const uno = await createGenerator({ presets: [presetRoku(), presetWind4()] })
const { css } = await uno.generate('i-jannchie-search i-jannchie-fill-info bg-surface-2', { preflights: false })
assert.match(css, /\.i-jannchie-search\{[^}]*mask/, 'i-jannchie-search drew nothing')
assert.match(css, /\.i-jannchie-fill-info\{[^}]*mask/, 'i-jannchie-fill-info drew nothing')
assert.ok(css.includes('var(--surface-2)'), 'bg-surface-2 does not read the token')

console.log('smoke: the built package loads in Node')
