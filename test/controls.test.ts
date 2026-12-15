import type { SegmentedOption } from '../src'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { RButton, RResizeHandle, RSegmented, RSwitch, schemeScript, useScheme } from '../src'

type View = 'list' | 'grid' | 'table'

const views: SegmentedOption<View>[] = [
  { value: 'list', label: 'List' },
  { value: 'grid', label: 'Grid' },
  { value: 'table', label: 'Table', icon: 'i-table', iconOnly: true },
]

describe('segmented', () => {
  it('is a radio group named by its label, with one tab stop on the chosen option', () => {
    const wrapper = mount(RSegmented<View>, { props: { options: views, label: 'View', modelValue: 'grid' } })
    expect(wrapper.attributes('role')).toBe('radiogroup')
    expect(wrapper.attributes('aria-label')).toBe('View')
    const radios = wrapper.findAll('[role=radio]')
    expect(radios.map(radio => radio.attributes('aria-checked'))).toEqual(['false', 'true', 'false'])
    expect(radios.map(radio => radio.attributes('tabindex'))).toEqual(['-1', '0', '-1'])
  })

  it('puts the tab stop on the first option when none is chosen', () => {
    const wrapper = mount(RSegmented<View>, { props: { options: views, label: 'View', modelValue: null } })
    expect(wrapper.findAll('[role=radio]').map(radio => radio.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
  })

  it('names an icon-only option by its label', () => {
    const wrapper = mount(RSegmented<View>, { props: { options: views, label: 'View', modelValue: 'list' } })
    const table = wrapper.findAll('[role=radio]')[2]!
    expect(table.attributes('aria-label')).toBe('Table')
    expect(table.text()).toBe('')
  })

  it('chooses on click', async () => {
    const wrapper = mount(RSegmented<View>, { props: { options: views, label: 'View', modelValue: 'list' } })
    await wrapper.findAll('[role=radio]')[1]!.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['grid']])
  })

  it('moves and chooses with the arrow keys, wrapping at the ends', async () => {
    const wrapper = mount(RSegmented<View>, { attachTo: document.body, props: { options: views, label: 'View', modelValue: 'list' } })
    const radios = wrapper.findAll('[role=radio]')
    await radios[0]!.trigger('keydown', { key: 'ArrowRight' })
    await radios[0]!.trigger('keydown', { key: 'ArrowLeft' })
    await radios[2]!.trigger('keydown', { key: 'Home' })
    await radios[0]!.trigger('keydown', { key: 'End' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['grid'], ['table'], ['list'], ['table']])
    expect(document.activeElement).toBe(radios[2]!.element)
    wrapper.unmount()
  })
})

describe('switch', () => {
  it('is a switch that flips its model', async () => {
    const wrapper = mount(RSwitch, { props: { modelValue: false, label: 'Notifications' } })
    expect(wrapper.attributes('role')).toBe('switch')
    expect(wrapper.attributes('aria-checked')).toBe('false')
    expect(wrapper.attributes('aria-label')).toBe('Notifications')
    await wrapper.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
  })

  it('does nothing when disabled', async () => {
    const wrapper = mount(RSwitch, { props: { modelValue: false, disabled: true } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('button', () => {
  it('is a .btn around its text, secondary unless told otherwise', () => {
    const wrapper = mount(RButton, { slots: { default: 'Save' } })
    expect(wrapper.element.tagName).toBe('BUTTON')
    expect(wrapper.attributes('type')).toBe('button')
    expect(wrapper.classes()).toEqual(['btn'])
    expect(wrapper.text()).toBe('Save')
    expect(wrapper.attributes('aria-label')).toBeUndefined()
  })

  it('maps variant, size and wide to classes, with the icon before the text', () => {
    const wrapper = mount(RButton, {
      props: { variant: 'danger', size: 'sm', wide: true, icon: 'i-trash', type: 'submit' },
      slots: { default: 'Delete' },
    })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['btn', 'btn--danger', 'btn--sm', 'btn--wide']))
    expect(wrapper.attributes('type')).toBe('submit')
    expect(wrapper.find('.i-trash').attributes('aria-hidden')).toBe('true')
    expect(wrapper.element.firstElementChild).toBe(wrapper.find('.i-trash').element)
  })

  it('without text is a square icon button named by its label', () => {
    const wrapper = mount(RButton, { props: { icon: 'i-refresh', label: 'Refresh' } })
    expect(wrapper.classes()).toEqual(['icon-btn'])
    expect(wrapper.attributes('aria-label')).toBe('Refresh')
    expect(wrapper.attributes('title')).toBe('Refresh')
    expect(wrapper.find('.i-refresh').attributes('aria-hidden')).toBe('true')
  })

  it('maps the variants of an icon alone to its classes', () => {
    const wrapper = mount(RButton, { props: { icon: 'i-play', label: 'Play', variant: 'primary', size: 'lg', round: true } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['icon-btn', 'icon-btn--primary', 'icon-btn--lg', 'icon-btn--round']))
    expect(mount(RButton, { props: { icon: 'i-edit', label: 'Rename', variant: 'secondary' } }).classes()).toContain('icon-btn--filled')
  })

  it('is a toggle only when pressed is given', async () => {
    const wrapper = mount(RButton, { props: { icon: 'i-shuffle', label: 'Shuffle' } })
    expect(wrapper.attributes('aria-pressed')).toBeUndefined()
    await wrapper.setProps({ pressed: false })
    expect(wrapper.attributes('aria-pressed')).toBe('false')
    await wrapper.setProps({ pressed: true })
    expect(wrapper.attributes('aria-pressed')).toBe('true')
  })

  it('shows a spinner in place of the icon and cannot be pressed while loading', async () => {
    const wrapper = mount(RButton, { props: { icon: 'i-save', loading: true }, slots: { default: 'Save' } })
    expect(wrapper.find('.spinner').exists()).toBe(true)
    expect(wrapper.find('.i-save').exists()).toBe(false)
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.attributes('disabled')).toBeDefined()
    await wrapper.setProps({ loading: false })
    expect(wrapper.find('.spinner').exists()).toBe(false)
    expect(wrapper.attributes('aria-busy')).toBeUndefined()
    expect(wrapper.attributes('disabled')).toBeUndefined()
  })
})

describe('scheme', () => {
  it('sets data-scheme on <html>, with transitions off for the moment of the change', async () => {
    const root = document.documentElement
    const seen: Array<string | null> = []
    const observer = new MutationObserver((records) => {
      seen.push(...records.map(record => record.attributeName))
    })
    observer.observe(root, { attributes: true })

    const { mode, scheme, cycle } = useScheme({ storageKey: 'test:scheme' })
    mode.value = 'light'
    await nextTick()
    expect(scheme.value).toBe('light')
    expect(root.dataset.scheme).toBe('light')
    expect(localStorage.getItem('test:scheme')).toBe('light')

    cycle()
    await nextTick()
    expect(mode.value).toBe('dark')
    expect(root.dataset.scheme).toBe('dark')
    // Left behind, the attribute would switch every transition of the app off.
    expect(Object.hasOwn(root.dataset, 'schemeSwitching')).toBe(false)

    await new Promise(resolve => setTimeout(resolve, 0))
    observer.disconnect()
    expect(seen).toContain('data-scheme-switching')
    expect(seen).toContain('data-scheme')
  })

  it('returns an inline script that reads the same storage key', () => {
    expect(schemeScript({ storageKey: 'app:scheme' })).toContain('"app:scheme"')
    expect(schemeScript()).toContain('"roku:scheme"')
  })
})

function mountHandle(props: Record<string, unknown> = {}) {
  const width = ref(232)
  function render() {
    return h(RResizeHandle, {
      'modelValue': width.value,
      'onUpdate:modelValue': (value: number) => (width.value = value),
      'label': 'Sidebar width',
      'min': 180,
      'max': 400,
      ...props,
    })
  }
  const host = mount(defineComponent({ setup: () => render }), { attachTo: document.body })
  return { wrapper: host.findComponent(RResizeHandle), width, unmount: () => host.unmount() }
}

function pointer(type: string, clientX: number): MouseEvent {
  return new MouseEvent(type, { clientX, button: 0, bubbles: true, cancelable: true })
}

describe('resize handle', () => {
  it('is a focusable separator that says its value and limits', () => {
    const { wrapper, unmount } = mountHandle()
    expect(wrapper.attributes()).toMatchObject({
      'role': 'separator',
      'aria-orientation': 'vertical',
      'aria-label': 'Sidebar width',
      'aria-valuenow': '232',
      'aria-valuemin': '180',
      'aria-valuemax': '400',
      'tabindex': '0',
    })
    unmount()
  })

  it('follows the pointer while dragged, within its limits', async () => {
    const { wrapper, width, unmount } = mountHandle()
    wrapper.element.dispatchEvent(pointer('pointerdown', 232))
    wrapper.element.dispatchEvent(pointer('pointermove', 300))
    await nextTick()
    expect(width.value).toBe(300)
    expect(wrapper.classes()).toContain('is-active')
    wrapper.element.dispatchEvent(pointer('pointermove', 900))
    await nextTick()
    expect(width.value).toBe(400)
    wrapper.element.dispatchEvent(pointer('pointerup', 900))
    await nextTick()
    expect(wrapper.classes()).not.toContain('is-active')
    // Released: the pointer no longer moves it.
    wrapper.element.dispatchEvent(pointer('pointermove', 200))
    await nextTick()
    expect(width.value).toBe(400)
    unmount()
  })

  it('widens a pane on the far side when dragged towards the start', async () => {
    const { wrapper, width, unmount } = mountHandle({ side: 'end' })
    wrapper.element.dispatchEvent(pointer('pointerdown', 600))
    wrapper.element.dispatchEvent(pointer('pointermove', 560))
    await nextTick()
    expect(width.value).toBe(272)
    unmount()
  })

  it('moves from the keyboard and returns to the starting width', async () => {
    const { wrapper, width, unmount } = mountHandle()
    await wrapper.trigger('keydown', { key: 'ArrowRight' })
    expect(width.value).toBe(248)
    await wrapper.trigger('keydown', { key: 'Home' })
    expect(width.value).toBe(180)
    await wrapper.trigger('keydown', { key: 'ArrowLeft' })
    expect(width.value).toBe(180)
    await wrapper.trigger('keydown', { key: 'End' })
    expect(width.value).toBe(400)
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(width.value).toBe(232)
    await wrapper.trigger('keydown', { key: 'End' })
    await wrapper.trigger('dblclick')
    expect(width.value).toBe(232)
    unmount()
  })

  it('remembers the width under its storage key', async () => {
    const first = mountHandle({ storageKey: 'test:sidebar' })
    await first.wrapper.trigger('keydown', { key: 'ArrowRight' })
    expect(localStorage.getItem('test:sidebar')).toBe('248')
    first.unmount()

    localStorage.setItem('test:sidebar', '9999')
    const second = mountHandle({ storageKey: 'test:sidebar' })
    await nextTick()
    expect(second.width.value).toBe(400)
    second.unmount()
    localStorage.removeItem('test:sidebar')
  })
})
