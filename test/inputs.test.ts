import type { TreeNode } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { RTable, RTree, useHotkey, useRovingFocus, useSortable } from '../src'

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

function hostView() {
  return h('div', [h('input', { id: 'text' }), h('button', { id: 'go' })])
}

function host(keys: string | string[], options = {}) {
  const handler = vi.fn()
  const wrapper = mount(defineComponent({
    setup() {
      useHotkey(keys, handler, options)
      return hostView
    },
  }), { attachTo: document.body })
  mounted.push(wrapper)
  return { handler, wrapper }
}

describe('usehotkey', () => {
  it('calls on its key, with ctrl or ⌘ as mod, and prevents the default', () => {
    const { handler } = host('mod+k')
    expect(press(document.body, 'k').defaultPrevented).toBe(false)
    const event = press(document.body, 'k', { ctrlKey: true, code: 'KeyK' })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
    press(document.body, 'k', { ctrlKey: true, shiftKey: true })
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('takes the letter under the finger, whatever the layout made of it', () => {
    const { handler } = host('alt+n')
    press(document.body, '˜', { altKey: true, code: 'KeyN' })
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('stays out of a field, unless the key holds a modifier', () => {
    const { handler } = host(['/', 'mod+k'])
    press(document.querySelector('#text')!, '/')
    expect(handler).not.toHaveBeenCalled()
    press(document.querySelector('#go')!, '/')
    expect(handler).toHaveBeenCalledTimes(1)
    press(document.querySelector('#text')!, 'k', { ctrlKey: true })
    expect(handler).toHaveBeenCalledTimes(2)
  })

  it('takes ? with or without shift, and leaves a key already taken', () => {
    const { handler } = host('?')
    press(document.body, '?', { shiftKey: true })
    expect(handler).toHaveBeenCalledTimes(1)
    const event = new KeyboardEvent('keydown', { key: '?', bubbles: true, cancelable: true })
    event.preventDefault()
    document.body.dispatchEvent(event)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('stops listening with the component, or when told', async () => {
    const on = ref(false)
    const { handler, wrapper } = host('n', { when: on })
    press(document.body, 'n')
    expect(handler).not.toHaveBeenCalled()
    on.value = true
    press(document.body, 'n')
    expect(handler).toHaveBeenCalledTimes(1)
    mounted.splice(mounted.indexOf(wrapper), 1)
    wrapper.unmount()
    press(document.body, 'n')
    expect(handler).toHaveBeenCalledTimes(1)
  })
})

function toolbar(orientation?: 'horizontal' | 'vertical') {
  const wrapper = mount(defineComponent({
    setup() {
      const el = ref<HTMLElement>()
      useRovingFocus(el, { orientation })
      return () => h('div', { ref: el, role: 'toolbar' }, [
        h('button', { id: 'a' }, 'a'),
        h('button', { id: 'b', disabled: true }, 'b'),
        h('input', { id: 'c' }),
        h('button', { id: 'd' }, 'd'),
      ])
    },
  }), { attachTo: document.body })
  mounted.push(wrapper)
}
const tabbable = () => [...document.querySelectorAll('[tabindex="0"]')].map(el => el.id)

describe('userovingfocus', () => {
  it('leaves one tab stop, and moves it with the arrows past what is disabled', async () => {
    toolbar()
    await nextTick()
    expect(tabbable()).toEqual(['a'])
    document.querySelector<HTMLElement>('#a')!.focus()
    press(document.activeElement!, 'ArrowRight')
    expect(document.activeElement?.id).toBe('c')
    expect(tabbable()).toEqual(['c'])
    // The field keeps the arrows that move its caret.
    press(document.activeElement!, 'ArrowRight')
    expect(document.activeElement?.id).toBe('c')
    document.querySelector<HTMLElement>('#d')!.focus()
    press(document.activeElement!, 'ArrowRight')
    expect(document.activeElement?.id).toBe('a')
    press(document.activeElement!, 'End')
    expect(document.activeElement?.id).toBe('d')
  })

  it('moves with up and down when vertical', async () => {
    toolbar('vertical')
    await nextTick()
    document.querySelector<HTMLElement>('#a')!.focus()
    press(document.activeElement!, 'ArrowRight')
    expect(document.activeElement?.id).toBe('a')
    press(document.activeElement!, 'ArrowDown')
    expect(document.activeElement?.id).toBe('c')
  })
})

async function list(handle?: string) {
  const items = ref(['a', 'b', 'c', 'd'])
  const moves: Array<[number, number]> = []
  const wrapper = mount(defineComponent({
    setup() {
      const el = ref<HTMLElement>()
      useSortable(el, {
        items: '.row',
        handle,
        onMove: (from, to) => {
          moves.push([from, to])
          const [item] = items.value.splice(from, 1)
          items.value.splice(to, 0, item!)
        },
      })
      return () => h('ul', { ref: el }, items.value.map(item => h('li', { key: item, class: 'row', id: item, tabindex: 0 }, [
        h('button', { class: 'sort-handle', id: `${item}-grip` }),
        item,
      ])))
    },
  }), { attachTo: document.body })
  mounted.push(wrapper)
  await nextTick()
  // Rows 20px tall, one after another.
  for (const [i, row] of [...document.querySelectorAll<HTMLElement>('.row')].entries()) {
    row.getBoundingClientRect = () => ({ top: i * 20, bottom: i * 20 + 20, height: 20, left: 0, right: 100, width: 100 } as DOMRect)
  }
  return { items, moves, wrapper }
}
function pointer(target: EventTarget, type: string, y: number) {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: 10, clientY: y, pointerType: 'mouse' }))
}

describe('usesortable', () => {
  it('moves an item to where it is dropped, and the others out of its way', async () => {
    const { items, moves } = await list()
    const row = document.querySelector('#a')!
    pointer(row, 'pointerdown', 10)
    pointer(globalThis, 'pointermove', 30)
    pointer(globalThis, 'pointermove', 55)
    expect(row.classList.contains('is-dragging')).toBe(true)
    expect(document.querySelector<HTMLElement>('#b')!.style.transform).toContain('-20px')
    expect(document.querySelector<HTMLElement>('#d')!.style.transform).toBe('')
    pointer(globalThis, 'pointerup', 55)
    await nextTick()
    expect(moves).toEqual([[0, 2]])
    expect(items.value).toEqual(['b', 'c', 'a', 'd'])
    expect(document.querySelector<HTMLElement>('#b')!.style.transform).toBe('')
  })

  it('puts the item back on esc', async () => {
    const { moves } = await list()
    pointer(document.querySelector('#d')!, 'pointerdown', 70)
    pointer(globalThis, 'pointermove', 10)
    press(globalThis as unknown as Element, 'Escape')
    pointer(globalThis, 'pointerup', 10)
    expect(moves).toEqual([])
  })

  it('drags only by the grip when there is one', async () => {
    const { moves } = await list('.sort-handle')
    pointer(document.querySelector('#a')!, 'pointerdown', 10)
    pointer(globalThis, 'pointermove', 55)
    pointer(globalThis, 'pointerup', 55)
    pointer(document.querySelector('#a-grip')!, 'pointerdown', 10)
    pointer(globalThis, 'pointermove', 55)
    pointer(globalThis, 'pointerup', 55)
    expect(moves).toEqual([[0, 2]])
  })

  it('moves the focused item with alt and an arrow, and keeps the focus on it', async () => {
    const { items } = await list('.sort-handle')
    document.querySelector<HTMLElement>('#b-grip')!.focus()
    press(document.activeElement!, 'ArrowUp', { altKey: true })
    await nextTick()
    expect(items.value).toEqual(['b', 'a', 'c', 'd'])
    expect(document.activeElement?.id).toBe('b-grip')
    press(document.activeElement!, 'ArrowUp', { altKey: true })
    expect(items.value).toEqual(['b', 'a', 'c', 'd'])
  })
})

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
