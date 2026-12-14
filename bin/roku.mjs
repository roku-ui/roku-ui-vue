#!/usr/bin/env node
// roku check [paths…]   find classes and tokens that do not exist, and colours written by hand
// roku docs [name]      print a page of the docs; without a name, the index
//
// Both read what ships in this package (manifest.json, docs/), so they describe
// the installed version and need no network.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const manifest = JSON.parse(readFileSync(path.join(root, 'manifest.json'), 'utf8'))

const help = `roku ${manifest.version}

  roku check [paths…] [--strict] [--json]
      Check source files (default: src) against the design:
        unknown-class   a variant or part that does not exist, such as btn--large      (error)
        extended-class  a variant or part the app added to a Roku UI block             (warning)
        unknown-token   var(--name) that neither Roku UI nor the app defines           (error)
        raw-color       a colour written by hand in a stylesheet instead of a token    (warning)
      Exits 1 on an error; with --strict, on a warning too.
      A line containing "roku-ignore" is skipped.

  roku docs [name]
      Print a page: a component (RDialog), a guide (rules, setup, recipes, theming,
      check), or a reference (tokens, classes, composables). No name: the index.
`

// ---------------------------------------------------------------------------
// check
// ---------------------------------------------------------------------------

const sourceExtensions = new Set(['.vue', '.css', '.html', '.ts', '.tsx', '.js', '.jsx', '.mjs'])
const skippedDirs = new Set(['node_modules', 'dist', '.git', '.output', '.nuxt', 'coverage'])

const classNames = new Set(manifest.classes.map(entry => entry.name))
const blocks = new Set(manifest.classes.filter(entry => entry.kind === 'block').map(entry => entry.name))
const tokenNames = new Set(manifest.tokens.map(token => token.name))

function walk(target, files) {
  const stat = statSync(target)
  if (stat.isFile()) {
    if (sourceExtensions.has(path.extname(target))) {
      files.push(target)
    }
    return
  }
  for (const name of readdirSync(target)) {
    if (!skippedDirs.has(name) && !name.endsWith('.gen.ts') && !name.endsWith('.d.ts')) {
      walk(path.join(target, name), files)
    }
  }
}

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1))
      previous = current
    }
  }
  return row[b.length]
}

function nearest(name, candidates) {
  let best
  let bestDistance = 3
  for (const candidate of candidates) {
    const d = distance(name, candidate)
    if (d < bestDistance) {
      best = candidate
      bestDistance = d
    }
  }
  return best
}

/** The ranges of `text` that are CSS: all of a .css file, the <style> blocks and style attributes of the rest. */
function styleRanges(file, text) {
  if (path.extname(file) === '.css') {
    return [[0, text.length]]
  }
  const ranges = []
  for (const match of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)) {
    const start = match.index + match[0].indexOf('>') + 1
    ranges.push([start, start + match[1].length])
  }
  for (const match of text.matchAll(/\sstyle="([^"]*)"/g)) {
    const start = match.index + match[0].indexOf('"') + 1
    ranges.push([start, start + match[1].length])
  }
  return ranges
}

const classPattern = /(?<![\w-])([a-z][a-z0-9]*(?:-[a-z0-9]+)*)((?:__[a-z0-9]+(?:-[a-z0-9]+)*)?(?:--[a-z0-9]+(?:-[a-z0-9]+)*)?)(?![\w-])/g
const varPattern = /var\(\s*(--[\w-]+)\s*([,)])/g
const colorPattern = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/gi

function checkFile(file, text, declared, ownClasses, problems) {
  const lineStarts = [0, ...[...text.matchAll(/\n/g)].map(match => match.index + 1)]
  const lines = text.split('\n')

  function report(index, rule, severity, message) {
    let line = lineStarts.findLastIndex(start => start <= index)
    if (line === -1) {
      line = 0
    }
    if (lines[line].includes('roku-ignore')) {
      return
    }
    problems.push({ file, line: line + 1, column: index - lineStarts[line] + 1, rule, severity, message })
  }

  for (const match of text.matchAll(classPattern)) {
    const [name, block, rest] = match
    if (!rest || !blocks.has(block) || classNames.has(name)) {
      continue
    }
    if (ownClasses.has(name)) {
      report(match.index, 'extended-class', 'warning', `\`.${name}\` adds to the Roku UI block \`.${block}\` from the app's own stylesheet. Give it a name of its own, so the block stays what the docs say it is.`)
      continue
    }
    const members = manifest.classes.filter(entry => entry.block === block && entry.kind !== 'block').map(entry => entry.name)
    const hint = members.length > 0 ? `\`.${block}\` has: ${members.join(', ')}` : `\`.${block}\` has no variants or parts`
    report(match.index, 'unknown-class', 'error', `\`.${name}\` does not exist. ${hint}.`)
  }

  for (const match of text.matchAll(varPattern)) {
    const [, name, next] = match
    // var(--x, fallback) says the property may be missing on purpose.
    if (next === ',' || tokenNames.has(name) || declared.has(name) || /^--(?:un|tw)-/.test(name)) {
      continue
    }
    const close = nearest(name, tokenNames)
    report(match.index, 'unknown-token', 'error', `\`${name}\` is not a Roku UI token and nothing here defines it.${close ? ` Did you mean \`${close}\`?` : ''}`)
  }

  for (const [start, end] of styleRanges(file, text)) {
    for (const match of text.slice(start, end).matchAll(colorPattern)) {
      const index = start + match.index
      const line = lineStarts.findLastIndex(lineStart => lineStart <= index)
      // Defining a custom property is how an app themes: that is where colours belong.
      if (/^\s*--[\w-]+\s*:/.test(lines[line]) || /--[\w-]+\s*:[^;]*$/.test(text.slice(lineStarts[line], index))) {
        continue
      }
      report(index, 'raw-color', 'warning', `A colour written by hand (\`${match[0].replace(/\($/, '(…)')}\`). Use a token, or define one for it.`)
    }
  }
}

function runCheck(args) {
  const flags = new Set(args.filter(arg => arg.startsWith('--')))
  const targets = args.filter(arg => !arg.startsWith('--'))
  const roots = (targets.length > 0 ? targets : ['src']).map(target => path.resolve(target))
  const files = []
  for (const target of roots) {
    if (!existsSync(target)) {
      console.error(`roku check: no such path: ${target}`)
      return 2
    }
    walk(target, files)
  }

  const texts = new Map(files.map(file => [file, readFileSync(file, 'utf8').replaceAll('\r\n', '\n')]))
  // A custom property counts as the app's own when it is written anywhere outside var(…):
  // declared in CSS, set from script, bound in a style object.
  const declared = new Set()
  for (const text of texts.values()) {
    for (const match of text.matchAll(/(?<!var\(\s*)(?<![\w-])(--[a-z][\w-]*)/gi)) {
      declared.add(match[1])
    }
  }

  // A class the app's own stylesheets define.
  const ownClasses = new Set()
  for (const [file, text] of texts) {
    for (const [start, end] of styleRanges(file, text)) {
      for (const match of text.slice(start, end).matchAll(/\.([a-z][\w-]*)/gi)) {
        ownClasses.add(match[1])
      }
    }
  }

  const problems = []
  for (const [file, text] of texts) {
    checkFile(file, text, declared, ownClasses, problems)
  }

  const errors = problems.filter(problem => problem.severity === 'error').length
  const warnings = problems.length - errors
  if (flags.has('--json')) {
    process.stdout.write(`${JSON.stringify(problems.map(problem => ({ ...problem, file: path.relative(process.cwd(), problem.file).replaceAll('\\', '/') })), null, 2)}\n`)
  }
  else {
    for (const problem of problems) {
      const where = `${path.relative(process.cwd(), problem.file).replaceAll('\\', '/')}:${problem.line}:${problem.column}`
      process.stdout.write(`${where}  ${problem.severity}  ${problem.message}  (${problem.rule})\n`)
    }
    process.stdout.write(`${files.length} files checked: ${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'}\n`)
  }
  return errors > 0 || (flags.has('--strict') && warnings > 0) ? 1 : 0
}

// ---------------------------------------------------------------------------
// docs
// ---------------------------------------------------------------------------

function runDocs(args) {
  const name = args[0]
  if (!name) {
    process.stdout.write(readFileSync(path.join(root, 'llms.txt'), 'utf8'))
    return 0
  }
  const candidates = [
    `docs/components/${name}.md`,
    `docs/components/R${name[0].toUpperCase()}${name.slice(1)}.md`,
    `docs/${name.toLowerCase()}.md`,
    `docs/reference/${name.toLowerCase()}.md`,
  ]
  const found = candidates.find(candidate => existsSync(path.join(root, candidate)))
  if (!found) {
    console.error(`roku docs: no page named "${name}". Run \`roku docs\` for the index.`)
    return 2
  }
  process.stdout.write(readFileSync(path.join(root, found), 'utf8'))
  return 0
}

const [command, ...rest] = process.argv.slice(2)
if (command === 'check') {
  process.exitCode = runCheck(rest)
}
else if (command === 'docs') {
  process.exitCode = runDocs(rest)
}
else {
  process.stdout.write(help)
  process.exitCode = command && command !== '--help' && command !== 'help' ? 2 : 0
}
