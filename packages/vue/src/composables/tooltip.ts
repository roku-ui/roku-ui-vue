import type { ObjectDirective } from 'vue'

// One bubble for the whole page, made at the first need: only one tooltip
// shows at a time.
const texts = new WeakMap<HTMLElement, string>()
let bubble: HTMLElement | undefined
let owner: HTMLElement | undefined
let timer: ReturnType<typeof setTimeout> | undefined
let hiddenAt = 0

/** Milliseconds the pointer rests before the bubble shows. */
const REST = 500
/** After one bubble, the next shows at once for this long: reading along a toolbar. */
const WARM = 300
const GAP = 6
const EDGE = 8

function place(): void {
  if (!bubble || !owner) {
    return
  }
  const at = owner.getBoundingClientRect()
  const size = bubble.getBoundingClientRect()
  const left = Math.min(Math.max(EDGE, at.left + at.width / 2 - size.width / 2), window.innerWidth - size.width - EDGE)
  // Over the control; under it when there is no room.
  const over = at.top - GAP - size.height
  const top = over >= EDGE ? over : at.bottom + GAP
  bubble.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
}

function hide(): void {
  clearTimeout(timer)
  if (!bubble || !owner) {
    return
  }
  if (owner.getAttribute('aria-describedby') === bubble.id) {
    owner.removeAttribute('aria-describedby')
  }
  owner = undefined
  bubble.hidden = true
  hiddenAt = performance.now()
  document.removeEventListener('scroll', hide, true)
  document.removeEventListener('keydown', onKey, true)
  window.removeEventListener('resize', hide)
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    hide()
  }
}

function show(el: HTMLElement): void {
  const text = texts.get(el)
  if (!text || !el.isConnected) {
    return
  }
  if (owner && owner !== el) {
    hide()
  }
  if (!bubble) {
    bubble = document.createElement('div')
    bubble.className = 'tooltip'
    bubble.id = 'roku-tooltip'
    bubble.setAttribute('role', 'tooltip')
    document.body.append(bubble)
  }
  owner = el
  bubble.textContent = text
  bubble.hidden = false
  // Said twice otherwise: the bubble often repeats the name of an icon button.
  if (el.getAttribute('aria-label') !== text && !el.hasAttribute('aria-describedby')) {
    el.setAttribute('aria-describedby', bubble.id)
  }
  place()
  document.addEventListener('scroll', hide, true)
  document.addEventListener('keydown', onKey, true)
  window.addEventListener('resize', hide)
}

function onEnter(event: Event): void {
  // A finger has no hover: the press is what it came for.
  if ((event as PointerEvent).pointerType === 'touch') {
    return
  }
  const el = event.currentTarget as HTMLElement
  clearTimeout(timer)
  timer = setTimeout(show, owner || performance.now() - hiddenAt < WARM ? 0 : REST, el)
}

function onLeave(event: Event): void {
  clearTimeout(timer)
  if (owner === event.currentTarget) {
    hide()
  }
}

function onFocus(event: Event): void {
  const el = event.currentTarget as HTMLElement
  // Only for the keyboard: a press already put the pointer there.
  if (el.matches(':focus-visible')) {
    clearTimeout(timer)
    show(el)
  }
}

const events: Array<[string, (event: Event) => void]> = [
  ['pointerenter', onEnter],
  ['pointerleave', onLeave],
  ['pointerdown', onLeave],
  ['focus', onFocus],
  ['blur', onLeave],
]

/**
 * A directive: `v-tooltip="'Refresh'"` shows a small label by a control when
 * the pointer rests on it or the keyboard reaches it, in place of the
 * browser's own `title`. Import it as `vTooltip` in `<script setup>` and it is
 * ready to use. An empty value shows nothing. It names nothing for a screen
 * reader when the text repeats the control's `aria-label`; <RButton> already
 * uses it for its `label`.
 */
export const vTooltip: ObjectDirective<HTMLElement, string | null | undefined> = {
  mounted(el, { value }) {
    texts.set(el, value ?? '')
    for (const [name, handler] of events) {
      el.addEventListener(name, handler)
    }
  },
  updated(el, { value }) {
    texts.set(el, value ?? '')
    if (owner === el) {
      if (value && bubble) {
        bubble.textContent = value
        place()
      }
      else {
        hide()
      }
    }
  },
  beforeUnmount(el) {
    for (const [name, handler] of events) {
      el.removeEventListener(name, handler)
    }
    if (owner === el) {
      hide()
    }
    texts.delete(el)
  },
  getSSRProps: () => ({}),
}
