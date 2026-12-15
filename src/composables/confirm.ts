import { ref } from 'vue'

export interface ConfirmOptions {
  title: string
  message?: string
  /** Label of the button that goes ahead. Defaults to <RConfirmHost>'s `confirmLabel`. */
  confirmLabel?: string
  /** Label of the button that backs out. Defaults to <RConfirmHost>'s `cancelLabel`. */
  cancelLabel?: string
  /** The action destroys something: the confirm button takes the danger tone and focus starts on cancel. */
  danger?: boolean
}

export interface ActiveConfirm extends ConfirmOptions {
  id: number
  resolve: (confirmed: boolean) => void
}

const active = ref<ActiveConfirm | null>(null)
let nextId = 1

function settle(confirmed: boolean): void {
  const current = active.value
  if (!current) {
    return
  }
  active.value = null
  current.resolve(confirmed)
}

function confirm(options: ConfirmOptions): Promise<boolean> {
  // A new question replaces a pending one, which resolves as cancelled.
  active.value?.resolve(false)
  return new Promise<boolean>((resolve) => {
    active.value = { ...options, id: nextId++, resolve }
  })
}

/**
 * A question with two answers, as a promise:
 * `if (await useConfirm().confirm({ title: 'Delete this?', danger: true })) …`.
 * Callable anywhere, not only in setup. Mount one <RConfirmHost /> in the app
 * to render it.
 */
export function useConfirm() {
  return {
    /** Answer the pending question with yes. */
    accept: () => settle(true),
    /** The pending question, or null. */
    active,
    /** Answer the pending question with no. */
    cancel: () => settle(false),
    /** Ask. Resolves true when confirmed, false when cancelled or replaced. */
    confirm,
  }
}
