import type { MaybeRefOrGetter } from "vue";
import { toValue, watch } from "vue";
import { takesText } from "../utils/fields";

export interface RovingFocusOptions {
  /** Selector of what the arrows move between. Defaults to the buttons, links and fields in it. */
  items?: string;
  /** The arrows that move: Left / Right (`horizontal`, the default), Up / Down (`vertical`), or all four. */
  orientation?: "horizontal" | "vertical" | "both";
  /** From the last one the arrow goes round to the first. Defaults to true. */
  loop?: boolean;
}

const defaultItems =
  'button, a[href], input, select, textarea, [role="button"], [role="checkbox"], [role="switch"]';

function usable(element: HTMLElement): boolean {
  return (
    !element.matches(':disabled, [aria-disabled="true"]') &&
    !element.closest("[hidden]") &&
    // Hidden by a stylesheet: on a narrow screen, say.
    (typeof element.checkVisibility !== "function" || element.checkVisibility())
  );
}

/**
 * One Tab stop for a row of controls, the arrow keys between them: a
 * `role="toolbar"`, the formatting buttons over an editor, a row of filter
 * chips. Tab goes into the group at the control last used and leaves it at
 * the next; Home / End go to the ends. Controls added later join the group. A
 * text field in the group keeps the arrows that move its caret. Give the
 * element a `role="toolbar"` and an `aria-label`. `<RSegmented>` and `<RTabs>`
 * do this already.
 */
export function useRovingFocus(
  container: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: RovingFocusOptions = {},
) {
  const selector = options.items ?? defaultItems;
  let current: HTMLElement | undefined;

  function items(): HTMLElement[] {
    const el = toValue(container);
    return el ? [...el.querySelectorAll<HTMLElement>(selector)].filter(usable) : [];
  }

  /** Every control out of the Tab order, but the current one (or the first). */
  function settle(all = items()): void {
    // The whole group is out of sight: the control last used stays its stop.
    if (all.length === 0) {
      return;
    }
    if (!current || !all.includes(current)) {
      current = all[0];
    }
    for (const item of all) {
      item.tabIndex = item === current ? 0 : -1;
    }
  }

  function moveTo(item: HTMLElement | undefined, all: HTMLElement[]): void {
    if (!item) {
      return;
    }
    current = item;
    settle(all);
    item.focus();
  }

  function onFocusin(event: FocusEvent): void {
    const item = (event.target as Element).closest<HTMLElement>(selector);
    const all = items();
    if (item && all.includes(item)) {
      current = item;
      settle(all);
    }
  }

  function onKeydown(event: KeyboardEvent): void {
    // A control in the group may have used the key: the arrow that opens a select.
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }
    const target = event.target as HTMLElement;
    const all = items();
    const at = all.findIndex((item) => item === target || item.contains(target));
    if (at === -1) {
      return;
    }
    const orientation = options.orientation ?? "horizontal";
    const across = orientation !== "vertical";
    const down = orientation !== "horizontal";
    const steps: Record<string, number | undefined> = {
      ArrowRight: across ? 1 : undefined,
      ArrowLeft: across ? -1 : undefined,
      ArrowDown: down ? 1 : undefined,
      ArrowUp: down ? -1 : undefined,
    };
    const loop = options.loop ?? true;
    let to: number | undefined;
    if (event.key === "Home" || event.key === "End") {
      if (takesText(target)) {
        return;
      }
      to = event.key === "Home" ? 0 : all.length - 1;
    } else if (steps[event.key] === undefined) {
      return;
    } else {
      // Up and Down open a select or step a number; Left and Right move the caret.
      if (takesText(target) || target.tagName === "SELECT") {
        return;
      }
      const next = at + steps[event.key]!;
      to = loop ? (next + all.length) % all.length : Math.min(Math.max(next, 0), all.length - 1);
    }
    event.preventDefault();
    moveTo(all[to], all);
  }

  watch(
    () => toValue(container),
    (el, _before, onCleanup) => {
      if (!el) {
        return;
      }
      settle();
      el.addEventListener("keydown", onKeydown);
      el.addEventListener("focusin", onFocusin);
      // Controls that come, go or turn disabled keep one stop in the group.
      const observer =
        typeof MutationObserver === "undefined" ? undefined : new MutationObserver(() => settle());
      observer?.observe(el, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["disabled", "hidden", "aria-disabled", "class", "style"],
      });
      // A stylesheet shows and hides them with the room there is.
      const sizes =
        typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => settle());
      sizes?.observe(el);
      onCleanup(() => {
        el.removeEventListener("keydown", onKeydown);
        el.removeEventListener("focusin", onFocusin);
        observer?.disconnect();
        sizes?.disconnect();
      });
    },
    { immediate: true, flush: "post" },
  );

  return {
    /** Focus the control last used in the group, or the first. */
    focus: (): void => {
      settle();
      current?.focus();
    },
  };
}
