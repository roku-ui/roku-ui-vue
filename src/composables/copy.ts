import { onScopeDispose, ref } from 'vue'

export interface CopyOptions {
  /** Milliseconds `copied` stays true. Defaults to 1500. */
  duration?: number
}

/**
 * Copies text to the clipboard and says so for a moment, so a button can show
 * a tick. `<RButton copy>` is this with a button around it; use the composable
 * for a row or a menu item that copies.
 */
export function useCopy(options: CopyOptions = {}) {
  const copied = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  async function copy(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text)
    }
    catch {
      return false
    }
    copied.value = true
    clearTimeout(timer)
    timer = setTimeout(() => {
      copied.value = false
    }, options.duration ?? 1500)
    return true
  }

  onScopeDispose(() => clearTimeout(timer))

  return {
    /** True for a moment after a copy went through. */
    copied,
    /** Copy the text. Resolves to false when the browser refused. */
    copy,
  }
}
