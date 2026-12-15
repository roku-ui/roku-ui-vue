import type { Ref } from 'vue'
import { onScopeDispose, ref, watch } from 'vue'

const count = ref(0)

/**
 * Whether a dialog, menu, select or popover is open anywhere. A page-level
 * keyboard shortcut checks this first and stays out of the way:
 * `if (hasOpenLayer()) return`.
 */
export function hasOpenLayer(): boolean {
  return count.value > 0
}

/**
 * Counts a layer of your own among the open ones while `open` is true, so
 * `hasOpenLayer()` knows about it. The library's own layers already do this.
 */
export function useLayer(open: Ref<boolean>): void {
  let counted = false
  function set(on: boolean): void {
    if (on === counted) {
      return
    }
    counted = on
    count.value += on ? 1 : -1
  }
  watch(open, set, { immediate: true })
  onScopeDispose(() => set(false))
}

/**
 * Calls `onOutside` for a pointer press that lands outside every element
 * `inside` returns, while `open` is true. How a select, a popover or a menu
 * closes when the page is clicked.
 */
export function useOutsidePress(
  open: Ref<boolean>,
  inside: () => Array<HTMLElement | null | undefined>,
  onOutside: () => void,
): void {
  function handle(event: PointerEvent): void {
    const target = event.target as Node | null
    if (inside().some(el => el?.contains(target))) {
      return
    }
    onOutside()
  }
  function listen(on: boolean): void {
    if (typeof document === 'undefined') {
      return
    }
    if (on) {
      document.addEventListener('pointerdown', handle, true)
    }
    else {
      document.removeEventListener('pointerdown', handle, true)
    }
  }
  watch(open, listen, { immediate: true })
  onScopeDispose(() => listen(false))
}
