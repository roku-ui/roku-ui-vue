import type { TreeNode } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import { RTable, RTree } from '../src'

const mounted: Array<{ unmount: () => void }> = []

// A list left open would count as an open layer in the next test.
afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    wrapper.unmount()
  }
  document.body.innerHTML = ''
})

function press(target: Element | Document, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

const many: TreeNode[] = Array.from({ length: 500 }, (_, i) => ({ key: `n${i}`, label: `Node ${i}` }))

describe('virtual rows', () => {
  it('draws only some rows of a long tree, and the rest when the keys go there', async () => {
    const current = ref<string>()
    const wrapper = mount(RTree, {
      attachTo: document.body,
      props: { 'nodes': many, 'label': 'Nodes', 'virtual': true, 'current': current.value, 'onUpdate:current': (key: string | undefined) => wrapper.setProps({ current: key }) },
    })
    await nextTick()
    const drawn = wrapper.findAll('[role=treeitem]')
    expect(drawn.length).toBeGreaterThan(0)
    expect(drawn.length).toBeLessThan(100)
    expect(wrapper.findAll('.tree__spacer')).toHaveLength(2)
    expect(wrapper.find('[tabindex="0"]').text()).toBe('Node 0')
    ;(wrapper.find('[tabindex="0"]').element as HTMLElement).focus()
    press(document.activeElement!, 'End')
    await nextTick()
    await nextTick()
    expect(wrapper.props('current')).toBe('n499')
    expect(document.activeElement?.textContent).toContain('Node 499')
    wrapper.unmount()
  })

  it('draws every row without it', () => {
    const wrapper = mount(RTable, { props: { columns: [{ key: 'label', title: 'Name' }], rows: many, label: 'Nodes' } })
    expect(wrapper.findAll('.table__row')).toHaveLength(500)
    expect(wrapper.find('.table__spacer').exists()).toBe(false)
  })

  it('numbers the rows of a virtual table', async () => {
    const wrapper = mount(RTable, { attachTo: document.body, props: { columns: [{ key: 'label', title: 'Name' }], rows: many, label: 'Nodes', virtual: true } })
    await nextTick()
    expect(wrapper.find('table').attributes('aria-rowcount')).toBe('501')
    expect(wrapper.findAll('.table__row')[1]!.attributes('aria-rowindex')).toBe('3')
    expect(wrapper.findAll('.table__row').length).toBeLessThan(100)
    wrapper.unmount()
  })
})
