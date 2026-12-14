// Writes the stylesheets of the package from src/styles. No processing: the
// sources are plain CSS and ship as written, comments included, so the files
// in dist read the same as the ones in src.
//
//   dist/components.css  the classes                    (load before utilities)
//   dist/tokens.css      tokens + element defaults      (load after utilities)
//   dist/style.css       reset + classes + tokens + element defaults, for an
//                        app with no utility framework
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('../src/styles/', import.meta.url)
const out = new URL('../dist/', import.meta.url)

function read(name) {
  return readFileSync(new URL(name, dir), 'utf8').replaceAll('\r\n', '\n').trimEnd()
}

function write(name, parts) {
  writeFileSync(new URL(name, out), `${parts.join('\n\n')}\n`)
}

const reset = read('reset.css')
const components = read('components.css')
const tokens = read('tokens.css')
const base = read('base.css')

mkdirSync(out, { recursive: true })
write('components.css', [components])
write('tokens.css', [tokens, base])
write('style.css', [reset, components, tokens, base])
