import type { Ref } from 'vue'
import type { IconSource } from '../utils/icon'
import { ref } from 'vue'

export type ToastTone = 'neutral' | 'success' | 'warning' | 'danger'

export interface ToastAction {
  label: string
  onSelect: () => void
}

export interface ToastOptions {
  message: string
  /** A second line under the message: which file, why. */
  description?: string
  /** An icon: a class, e.g. `i-jannchie-check`, or a component. */
  icon?: IconSource
  tone?: ToastTone
  /** Work is under way: a spinner in place of the icon, and it stays until it is dismissed or replaced by a toast with its `key`. */
  loading?: boolean
  /** Toasts with the same key replace each other instead of stacking (a volume level, a save state). */
  key?: string
  /** Milliseconds before it leaves. Defaults to 1800, or 6000 with an action or a description. `Infinity` keeps it until it is dismissed. It waits while the pointer or the focus is on it. */
  duration?: number
  /** One thing to do about the message: undo, open. */
  action?: ToastAction
}

export interface Toast {
  id: number
  key: string
  message: string
  tone: ToastTone
  duration: number
  description?: string
  loading: boolean
  icon?: IconSource
  action?: ToastAction
}

const maxToasts = 3
const defaultDuration = 1800
const longDuration = 6000

const toasts: Ref<Toast[]> = ref([])
const timers = new Map<number, ReturnType<typeof setTimeout>>()
/** The toast under the pointer or with the focus: none leaves meanwhile. */
let held: number | undefined
let nextId = 1

function dismiss(id: number): void {
  const timer = timers.get(id)
  if (timer) {
    clearTimeout(timer)
    timers.delete(id)
  }
  toasts.value = toasts.value.filter(toast => toast.id !== id)
  // It goes without the pointer leaving it.
  release(id)
}

function schedule(toast: Toast): void {
  const existing = timers.get(toast.id)
  if (existing) {
    clearTimeout(existing)
    timers.delete(toast.id)
  }
  if (held === undefined && Number.isFinite(toast.duration)) {
    timers.set(toast.id, setTimeout(dismiss, toast.duration, toast.id))
  }
}

/** Keep every toast while this one is being read. */
function hold(id: number): void {
  held = id
  for (const timer of timers.values()) {
    clearTimeout(timer)
  }
  timers.clear()
}

/** Let them go again, each after its whole time. */
function release(id: number): void {
  if (held === id) {
    held = undefined
    for (const toast of toasts.value) {
      schedule(toast)
    }
  }
}

function show(options: ToastOptions | string): number {
  const input = typeof options === 'string' ? { message: options } : options
  const key = input.key ?? `toast-${nextId}`
  const current = toasts.value.find(toast => toast.key === key)
  const toast: Toast = {
    id: current?.id ?? nextId++,
    key,
    message: input.message,
    description: input.description,
    loading: input.loading ?? false,
    icon: input.icon,
    tone: input.tone ?? 'neutral',
    duration: input.duration ?? (input.loading ? Infinity : input.action || input.description ? longDuration : defaultDuration),
    action: input.action,
  }

  if (current) {
    toasts.value = toasts.value.map(item => item.id === toast.id ? toast : item)
  }
  else {
    const next = [...toasts.value, toast]
    for (const dropped of next.slice(0, Math.max(0, next.length - maxToasts))) {
      dismiss(dropped.id)
    }
    toasts.value = next.slice(-maxToasts)
  }
  schedule(toast)
  return toast.id
}

/**
 * Short messages that leave by themselves. Callable anywhere, not only in
 * setup: `useToast().show('Saved')`. Mount one <RToastHost /> in the app to
 * render them. At most three show at once.
 */
export function useToast() {
  return {
    /** Remove a toast now, by the id `show` returned. */
    dismiss,
    /** Keep the toasts from leaving while one is read, by its id. <RToastHost> does this for the pointer and the focus. */
    hold,
    /** Undo `hold`. */
    release,
    /** Show a toast. Returns its id. */
    show,
    /** The toasts showing now, oldest first. */
    toasts,
  }
}
