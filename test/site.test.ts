import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import manifest from '../manifest.json'

// The demos are the examples of the component pages: scripts/manifest.mjs
// copies each into its page, and the documentation site runs it.
const demos = import.meta.glob<{ default: object }>('../site/demos/*.vue', { eager: true })
const sources = import.meta.glob<string>('../site/demos/*.vue', { eager: true, query: '?raw', import: 'default' })
const pages = import.meta.glob<string>('../docs/components/*.md', { eager: true, query: '?raw', import: 'default' })

describe('the demos', () => {
  it('exist for every component', () => {
    const names = Object.keys(demos).map(file => file.replace(/^.*\/(\w+)\.vue$/, '$1')).sort()
    expect(names).toEqual(manifest.components.map(component => component.name).sort())
  })

  it.each(Object.entries(demos))('%s mounts', (_file, demo) => {
    const wrapper = mount(demo.default, { attachTo: document.body })
    expect(wrapper.html()).not.toBe('')
    wrapper.unmount()
  })

  it('are what the component pages show', () => {
    for (const [file, source] of Object.entries(sources)) {
      const page = pages[file.replace('/site/demos/', '/docs/components/').replace('.vue', '.md')] ?? ''
      expect(page.replaceAll('\r\n', '\n'), file).toContain(source.replaceAll('\r\n', '\n').trim())
    }
  })
})
