// Turns the Markdown that ships in the package into pages of the site, at
// build time: `import doc from '../docs/setup.md'` gives { title, lead, body,
// headings }. Nothing is rendered in the browser.
//
// The same files are served as they are under /docs/, with /llms.txt and
// /manifest.json, so an agent reading the site gets the Markdown.
import type { Plugin, ResolvedConfig } from 'vite'
import { copyFileSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import MarkdownIt from 'markdown-it'
import { createCssVariablesTheme, createHighlighter } from 'shiki'

export interface DocHeading {
  id: string
  text: string
  level: number
}

export interface Doc {
  title: string
  /** What comes before the first section: the page's opening paragraphs. */
  lead: string
  /** The sections. */
  body: string
  headings: DocHeading[]
}

interface Page {
  [key: PropertyKey]: unknown
  /** The file, relative to the docs directory: `components/RDialog.md`. */
  file: string
  headings: DocHeading[]
  slugs: Map<string, number>
  title: string
}

const languages = ['vue', 'ts', 'html', 'css', 'sh', 'json']
const copyButton = '<button type="button" class="icon-btn icon-btn--sm code__copy" data-copy aria-label="Copy" title="Copy"><span class="i-jannchie-copy" aria-hidden="true"></span></button>'

/** The id GitHub gives a heading, so the links between the docs work in both places. */
function slug(text: string, taken: Map<string, number>): string {
  const base = text.toLowerCase().trim().replaceAll(/[^\p{L}\p{N}\- ]/gu, '').replaceAll(' ', '-')
  const count = taken.get(base) ?? 0
  taken.set(base, count + 1)
  return count === 0 ? base : `${base}-${count}`
}

/** A link between two docs, as the route of the page it leads to. */
function route(href: string, from: string, base: string): string | undefined {
  if (/^[a-z]+:|^\/\//i.test(href)) {
    return undefined
  }
  const [file = '', hash] = href.split('#')
  if (!file) {
    return `#${hash}`
  }
  if (!file.endsWith('.md')) {
    return undefined
  }
  const target = path.posix.join(path.posix.dirname(from), file).replace(/^docs\//, '').replace(/\.md$/, '')
  return `${base}${target}${hash ? `#${hash}` : ''}`
}

function walk(dir: string, files: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) {
      walk(full, files)
    }
    else {
      files.push(full)
    }
  }
  return files
}

export async function markdown(options: {
  root: string
  /** The paths of the site's pages: `/components/RDialog`. Each is built as a file of its own. */
  routes?: string[]
}): Promise<Plugin> {
  const docs = path.join(options.root, 'docs')
  let config: ResolvedConfig

  const theme = createCssVariablesTheme({ name: 'roku', variablePrefix: '--code-' })
  const highlighter = await createHighlighter({ themes: [theme], langs: languages })

  const md = new MarkdownIt({ html: false, linkify: false })

  md.renderer.rules.heading_open = (tokens, index, _options, page) => {
    const env = page as unknown as Page
    const token = tokens[index]!
    const text = (tokens[index + 1]?.content ?? '').replaceAll('`', '')
    const level = Number(token.tag.slice(1))
    if (level === 1) {
      env.title ||= text
      return '<h1>'
    }
    const id = slug(text, env.slugs)
    if (level <= 3) {
      env.headings.push({ id, text, level })
    }
    return `<${token.tag} id="${md.utils.escapeHtml(id)}">`
  }

  md.renderer.rules.link_open = (tokens, index, _options, page) => {
    const env = page as unknown as Page
    const href = String(tokens[index]!.attrGet('href') ?? '')
    const to = route(href, env.file, config.base)
    if (to === undefined) {
      return `<a href="${md.utils.escapeHtml(href)}" target="_blank" rel="noreferrer">`
    }
    // data-route: the page turns the click into a navigation of the router.
    return `<a href="${md.utils.escapeHtml(to)}"${to.startsWith('#') ? '' : ' data-route'}>`
  }

  md.renderer.rules.fence = (tokens, index, _options, page) => {
    const env = page as unknown as Page
    const token = tokens[index]!
    const lang = token.info.trim().split(/\s+/)[0] ?? ''
    const code = token.content.replace(/\n$/, '')
    const pre = languages.includes(lang)
      ? highlighter.codeToHtml(code, { lang, theme: 'roku' })
      : `<pre><code>${md.utils.escapeHtml(code)}</code></pre>`
    // The reference of the classes shows each example as it renders, above its markup.
    const preview = env.file === 'reference/classes.md' && lang === 'html'
      ? `<div class="demo demo--attached not-prose">${code}</div>`
      : ''
    return `${preview}<div class="code">${copyButton}${pre}</div>`
  }

  function render(source: string, file: string): Doc {
    const env: Page = { file, headings: [], slugs: new Map(), title: '' }
    const html = md.render(source.replaceAll(/^<!-- (?:(?:api|demo):(?:start|end)|Generated by [^\n]*) -->\n?/gm, ''), env)
      // The title is shown by the page header.
      .replace(/<h1>[\s\S]*?<\/h1>\n?/, '')
    const firstSection = html.search(/<h2[ >]/)
    return {
      title: env.title,
      lead: firstSection === -1 ? html : html.slice(0, firstSection),
      body: firstSection === -1 ? '' : html.slice(firstSection),
      headings: env.headings,
    }
  }

  /** What is served as it is: the Markdown, its index and the manifest. */
  function raw(): Array<{ url: string, file: string }> {
    return [
      ...walk(docs).map(file => ({ url: `docs/${path.relative(docs, file).replaceAll('\\', '/')}`, file })),
      { url: 'llms.txt', file: path.join(options.root, 'llms.txt') },
      { url: 'manifest.json', file: path.join(options.root, 'manifest.json') },
    ]
  }

  return {
    name: 'roku-markdown',
    enforce: 'pre',
    configResolved(resolved) {
      config = resolved
    },
    transform(code, id) {
      const [file = ''] = id.split('?')
      if (!file.endsWith('.md')) {
        return
      }
      const relative = path.relative(docs, file).replaceAll('\\', '/')
      // A page of the site itself (home.md) links as if it lay beside the docs.
      const doc = render(code, relative.startsWith('..') ? path.basename(file) : relative)
      return { code: `export default ${JSON.stringify(doc)}`, map: null }
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const url = decodeURIComponent((request.url ?? '').split('?')[0]!).replace(config.base, '')
        const found = raw().find(entry => entry.url === url)
        if (!found) {
          next()
          return
        }
        response.setHeader('Content-Type', url.endsWith('.json') ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8')
        response.end(readFileSync(found.file))
      })
    },
    generateBundle() {
      for (const entry of raw()) {
        this.emitFile({ type: 'asset', fileName: entry.url, source: readFileSync(entry.file) })
      }
    },
    // Every page is a file, so its address answers whoever asks for it: a
    // crawler or an agent as well as a browser. Any other path is 404.html,
    // which is the app again, showing that the page does not exist.
    writeBundle(output) {
      if (!output.dir) {
        return
      }
      const names = (options.routes ?? []).map(route => route.replaceAll(/^\/|\/$/g, '')).filter(Boolean)
      for (const name of [...names, '404']) {
        const file = path.join(output.dir, `${name}.html`)
        mkdirSync(path.dirname(file), { recursive: true })
        copyFileSync(path.join(output.dir, 'index.html'), file)
      }
    },
  }
}
