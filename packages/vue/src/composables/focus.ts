import type { Ref } from "vue";
import { nextTick, onUnmounted, watch } from "vue";

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export interface FocusTrapOptions {
  /** Element to focus when the container opens. Defaults to the first focusable inside it. */
  initialFocus?: () => HTMLElement | null | undefined;
  /** Keep Tab inside the container. Defaults to true. */
  trap?: boolean;
}

/** The elements inside `container` that Tab stops at, in order. */
export function focusableIn(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(focusableSelector)].filter((el) =>
    typeof el.checkVisibility === "function" ? el.checkVisibility() : true,
  );
}

/** Where the focus went back to from each layer that closed. */
const returned = new WeakMap<Element, HTMLElement | null>();

/** What had the focus before a layer. When that is in another layer that has closed since, what had it before that one. */
function comeFrom(target: HTMLElement | null): HTMLElement | null {
  const passed = new Set<Element>();
  let from = target;
  let el: Element | null = target;
  while (el) {
    if (returned.has(el) && !passed.has(el)) {
      passed.add(el);
      from = returned.get(el) ?? null;
      el = from;
    } else {
      el = el.parentElement;
    }
  }
  return from;
}

/**
 * Focus for a layer that opens over the page: moves focus into `container`
 * when `isOpen` turns true, keeps Tab cycling inside it, and gives focus back
 * to where it was when the layer closes. Bind the returned `onKeydown` to the
 * container. <RDialog> does all of this already; use this for a layer of your
 * own (a drawer, a sheet).
 */
export function useFocusTrap(
  isOpen: Ref<boolean>,
  container: Ref<HTMLElement | null | undefined>,
  options: FocusTrapOptions = {},
) {
  let restoreTarget: HTMLElement | null = null;
  let layer: HTMLElement | null = null;

  /** Where the focus goes now that the layer has closed. */
  function leave(): HTMLElement | null {
    const target = comeFrom(restoreTarget);
    if (layer) {
      returned.set(layer, target);
    }
    restoreTarget = null;
    layer = null;
    return target;
  }

  watch(
    isOpen,
    async (open) => {
      if (open) {
        restoreTarget =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        await nextTick();
        const el = container.value;
        if (!el) {
          return;
        }
        layer = el;
        returned.delete(el);
        const target = options.initialFocus?.() ?? focusableIn(el)[0] ?? el;
        target.focus({ preventScroll: true });
        return;
      }
      const target = leave();
      if (target?.isConnected) {
        target.focus({ preventScroll: true });
      }
    },
    { flush: "post", immediate: true },
  );

  // Taken off the page while open. What took its place may have the focus already.
  onUnmounted(() => {
    const active = document.activeElement;
    const free = !active || active === document.body || layer?.contains(active);
    const target = leave();
    if (free && target?.isConnected) {
      target.focus({ preventScroll: true });
    }
  });

  function onKeydown(event: KeyboardEvent): void {
    if (event.key !== "Tab" || options.trap === false) {
      return;
    }
    const el = container.value;
    if (!el) {
      return;
    }
    const items = focusableIn(el);
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !el.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !el.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  }

  return { onKeydown };
}
