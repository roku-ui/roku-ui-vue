// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createGenerator, presetWind4 } from 'unocss'
import { afterAll, describe, expect, it } from 'vitest'
import { presetRoku } from '../src/uno'

const root = fileURLToPath(new URL('../', import.meta.url))
const manifest = JSON.parse(readFileSync(path.join(root, 'manifest.json'), 'utf8')) as {
  tokens: Array<{ name: string, description: string, group: string }>
  classes: Array<{ name: string, description: string }>
  components: Array<{ name: string, description: string, props: Array<{ name: string, description: string }> }>
}

function run(script: string, args: string[], cwd = root) {
  const result = spawnSync(process.execPath, [path.join(root, script), ...args], { cwd, encoding: 'utf8' })
  return { status: result.status, out: result.stdout + result.stderr }
}

describe('the generated docs', () => {
  it('are up to date with the sources', () => {
    const result = run('scripts/manifest.mjs', ['--check'])
    expect(result.out).not.toContain('Out of date')
    expect(result.status).toBe(0)
  }, 120_000)

  it('say when to use every class and every token', () => {
    // Chart colours are a numbered series: the group says what they are.
    const silentTokens = manifest.tokens.filter(token => !token.description && token.group !== 'Charts')
    expect(silentTokens.map(token => token.name)).toEqual([])
    const silentClasses = manifest.classes.filter(entry => !entry.description)
    expect(silentClasses.map(entry => entry.name)).toEqual([])
  })

  it('describe every component and every prop', () => {
    for (const component of manifest.components) {
      expect(component.description, component.name).not.toBe('')
      const silent = component.props.filter(prop => !prop.description).map(prop => `${component.name}.${prop.name}`)
      expect(silent).toEqual([])
    }
  })

  it('index every component page in llms.txt', () => {
    const index = readFileSync(path.join(root, 'llms.txt'), 'utf8')
    for (const component of manifest.components) {
      expect(index).toContain(`docs/components/${component.name}.md`)
    }
  })
})

/** The declarations of the rule written exactly as `selector` in components.css. */
function declarations(selector: string): string {
  const css = readFileSync(path.join(root, 'src/styles/components.css'), 'utf8')
  const start = css.indexOf(`\n${selector} {`)
  expect(start, selector).not.toBe(-1)
  return css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start)).trim()
}

describe('the form controls', () => {
  it('mark an invalid value the same way on a field and on the button of a select', () => {
    expect(declarations('.select-trigger[aria-invalid=\'true\']')).toBe(declarations('.input[aria-invalid=\'true\']'))
  })

  it('have a large size of the same height on a field and on the button of a select', () => {
    expect(declarations('.input--lg')).toContain('2.25rem')
    expect(declarations('.select-trigger--lg')).toContain('height: 2.25rem')
  })
})

describe('roku check', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'roku-check-'))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  function check(files: Record<string, string>, args: string[] = []) {
    const src = path.join(dir, `case-${Math.random().toString(36).slice(2)}`)
    mkdirSync(src, { recursive: true })
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(path.join(src, name), content)
    }
    const result = run('bin/roku.mjs', ['check', src, '--json', ...args])
    return { status: result.status, problems: JSON.parse(result.out) as Array<{ rule: string, severity: string, line: number, message: string }> }
  }

  it('passes code that uses what exists', () => {
    const result = check({
      'Page.vue': `<template>
  <button class="btn btn--primary btn--sm" :class="{ 'is-active': on }">Save</button>
  <div class="dialog__footer my-card my-card--wide" />
</template>
<style scoped>
.my-card { background: var(--surface-2); border-radius: var(--radius-lg); color: var(--mine, red); }
.my-card--wide { --my-gap: 1rem; gap: var(--my-gap); }
</style>
`,
    })
    expect(result.problems).toEqual([])
    expect(result.status).toBe(0)
  })

  it('reports a variant or part that does not exist, and lists the ones that do', () => {
    const result = check({ 'Page.vue': `<template>\n  <button class="btn btn--large">Save</button>\n  <div class="dialog__content" />\n</template>\n` })
    expect(result.status).toBe(1)
    expect(result.problems.map(problem => [problem.rule, problem.line])).toEqual([['unknown-class', 2], ['unknown-class', 3]])
    expect(result.problems[0]!.message).toContain('btn--primary')
  })

  it('reports a token that does not exist, with the nearest one', () => {
    const result = check({ 'a.css': `.card { color: var(--text-4); }\n` })
    expect(result.status).toBe(1)
    expect(result.problems[0]).toMatchObject({ rule: 'unknown-token', severity: 'error' })
    expect(result.problems[0]!.message).toContain('--text-')
  })

  it('accepts a custom property the app defines anywhere', () => {
    const result = check({
      'a.css': `.card { color: var(--brand); }\n`,
      'theme.ts': `document.documentElement.style.setProperty('--brand', value)\n`,
    })
    expect(result.problems).toEqual([])
  })

  it('warns about a colour written by hand, but not in the definition of a custom property', () => {
    const result = check({ 'a.css': `:root { --brand: #7c9cff; }\n.card { color: #fff; background: rgb(0 0 0 / 50%); }\n` })
    expect(result.status).toBe(0)
    expect(result.problems.map(problem => [problem.rule, problem.severity, problem.line])).toEqual([
      ['raw-color', 'warning', 2],
      ['raw-color', 'warning', 2],
    ])
    expect(check({ 'a.css': `.card { color: #fff; }\n` }, ['--strict']).status).toBe(1)
  })

  it('warns when the app adds to a block of the library', () => {
    const result = check({ 'a.css': `.btn--huge { height: 3rem; }\n` })
    expect(result.problems.map(problem => problem.rule)).toEqual(['extended-class'])
  })

  it('skips a line marked roku-ignore', () => {
    const result = check({ 'a.css': `.video { background: #000; /* roku-ignore: letterbox */ }\n` })
    expect(result.problems).toEqual([])
  })

  it('finds nothing in the playground', () => {
    const result = run('bin/roku.mjs', ['check', 'playground', '--strict'])
    expect(result.out).toContain('0 errors, 0 warnings')
    expect(result.status).toBe(0)
  })

  it('prints a page of the docs', () => {
    expect(run('bin/roku.mjs', ['docs', 'RDialog']).out).toContain('# RDialog')
    expect(run('bin/roku.mjs', ['docs', 'rules']).out).toContain('# Rules')
    expect(run('bin/roku.mjs', ['docs']).out).toContain('# Roku UI')
    expect(run('bin/roku.mjs', ['docs', 'nope']).status).toBe(2)
  })
})

describe('uno preset', () => {
  it('names colour utilities after the tokens', async () => {
    const uno = await createGenerator({ presets: [presetRoku({ icons: false }), presetWind4()] })
    const { css, matched } = await uno.generate('bg-fill-hover text-text-2 border-line bg-surface-2 text-danger bg-accent', { preflights: false })
    expect([...matched].sort()).toEqual(['bg-accent', 'bg-fill-hover', 'bg-surface-2', 'border-line', 'text-danger', 'text-text-2'])
    expect(css).toContain('var(--fill-hover)')
    expect(css).toContain('var(--text-2)')
    expect(css).toContain('var(--surface-2)')
  })

  it('registers the icon collections', async () => {
    const uno = await createGenerator({ presets: [presetRoku()] })
    const { matched } = await uno.generate('i-jannchie-plus i-jannchie-fill-play', { preflights: false })
    expect([...matched].sort()).toEqual(['i-jannchie-fill-play', 'i-jannchie-plus'])
  })

  it('puts the reset below the classes and leaves the utilities outside any layer', async () => {
    const uno = await createGenerator({ presets: [presetRoku({ icons: false }), presetWind4()] })
    const { css } = await uno.generate('resize-none rounded-md', { preflights: true })
    const reset = css.match(/@layer roku\.reset\s*\{([\s\S]*?)\n\}/)
    expect(reset?.[1]).toMatch(/box-sizing:\s*border-box/)
    const outside = css.replaceAll(/@layer [\w.]+\s*\{[\s\S]*?\n\}/g, '')
    expect(outside).toMatch(/\.resize-none\s*\{/)
    expect(outside).toContain('--radius-md:')
    expect(css).not.toMatch(/@layer (?!roku\.reset)[\w.]+\s*\{/)
  })

  it('leaves the cascade layers to an app that sets them', async () => {
    const uno = await createGenerator({ presets: [presetRoku({ icons: false }), presetWind4()], outputToCssLayers: false })
    const { css } = await uno.generate('resize-none', { preflights: true })
    expect(css).not.toContain('@layer')
  })
})
