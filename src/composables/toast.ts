import { ref } from 'vue'

export type ToastTone = 'neutral' | 'success' | 'danger'

export interface ToastAction {
  label: string
  onSelect: () => void
}

export interface ToastOptions {
  message: string
  /** Icon class, e.g. `i-jannchie-check`. */
  icon?: string
  tone?: ToastTone
  /** Toasts with the same key replace each other instead of stacking (a volume level, a save state). */
  key?: string
  /** Milliseconds before it leaves. Defaults to 1800, or 6000 with an action. */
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
  icon?: string
  action?: ToastAction
}

const maxToasts = 3
const defaultDuration = 1800
const actionDuration = 6000

const toasts = ref<Toast[]>([])
const timers = new Map<number, ReturnType<typeof setTimeout>>()
let nextId = 1

function dismiss(id: number): void {
  const timer = timers.get(id)
  if (timer) {
    clearTimeout(timer)
    timers.delete(id)
  }
  toasts.value = toasts.value.filter(toast => toast.id !== id)
}

function schedule(toast: Toast): void {
  const existing = timers.get(toast.id)
  if (existing) {
    clearTimeout(existing)
  }
  timers.set(toast.id, setTimeout(dismiss, toast.duration, toast.id))
}

function show(options: ToastOptions | string): number {
  const input = typeof options === 'string' ? { message: options } : options
  const key = input.key ?? `toast-${nextId}`
  const current = toasts.value.find(toast => toast.key === key)
  const toast: Toast = {
    id: current?.id ?? nextId++,
    key,
    message: input.message,
    icon: input.icon,
    tone: input.tone ?? 'neutral',
    duration: input.duration ?? (input.action ? actionDuration : defaultDuration),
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
    /** Show a toast. Returns its id. */
    show,
    /** The toasts showing now, oldest first. */
    toasts,
  }
}
