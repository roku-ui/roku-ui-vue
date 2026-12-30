import type { IconSource } from "../utils/icon";
import { shallowRef } from "vue";

export interface MenuAction {
  id: string;
  label: string;
  /** An icon: a class, e.g. `i-jannchie-trash`, or a component. */
  icon?: IconSource;
  disabled?: boolean;
  /** The action destroys something. */
  danger?: boolean;
  /** A keyboard shortcut shown at the far edge, as text: `Ctrl+D`. */
  shortcut?: string;
  /** Makes it an option that is on or off, with a tick while on: the order of a list, what a view shows. */
  checked?: boolean;
  /** Items of a submenu, or a function that loads them when the item is reached. They may have submenus too. */
  submenu?: MenuItem[] | (() => Promise<MenuItem[]> | MenuItem[]);
  /** What the item does. The menu closes first; a returned promise is awaited. */
  onSelect?: () => unknown;
}

export interface MenuDivider {
  id: string;
  divider: true;
}

/** A quiet name over the items after it. */
export interface MenuHeading {
  id: string;
  heading: string;
}

export type MenuItem = MenuAction | MenuDivider | MenuHeading;

export interface MenuRequest {
  /** Where the menu's corner goes, in viewport pixels. It is moved to stay inside the window. */
  x: number;
  y: number;
  items: MenuItem[];
  /** The button it is under. A press on it does not close the menu by itself: `openFromAnchor` does. */
  anchor?: HTMLElement;
}

const request = shallowRef<MenuRequest | null>(null);

function open(input: MenuRequest): void {
  request.value = input;
}

function close(): void {
  request.value = null;
}

function under(element: HTMLElement): { x: number; y: number } {
  const rect = element.getBoundingClientRect();
  return { x: rect.left, y: rect.bottom + 4 };
}

function openFromEvent(event: MouseEvent | KeyboardEvent, items: MenuItem[]): void {
  event.preventDefault();
  event.stopPropagation();
  // From the keyboard (the Menu key, Shift+F10) there is no pointer: the menu opens under the element that had the key.
  if (!("clientX" in event)) {
    open({
      ...under((event.currentTarget as HTMLElement) ?? (event.target as HTMLElement)),
      items,
    });
    return;
  }
  open({ x: event.clientX, y: event.clientY, items });
}

function openFromAnchor(element: HTMLElement, items: MenuItem[]): void {
  if (request.value?.anchor === element) {
    close();
  } else {
    open({ ...under(element), items, anchor: element });
  }
}

/**
 * A menu of actions opened at the pointer (`@contextmenu="openFromEvent($event, items)"`)
 * or under a button (`openFromAnchor(button, items)`). Callable anywhere, not
 * only in setup. Mount one <RMenuHost /> in the app to render it. For choosing
 * one value out of several, use <RSelect> instead.
 */
export function useMenu() {
  return {
    /** Close the menu. It also closes by itself: on a choice, Esc, a press outside, a scroll. */
    close,
    /** Open at a point of the window: `open({ x, y, items })`. */
    open,
    /** Open under an element, usually the button that was pressed. Close it when it is open there already: a second press. */
    openFromAnchor,
    /** Open at the pointer; also stops the browser's own context menu. Given a keyboard event (the Menu key, Shift+F10), under the element that had the key. */
    openFromEvent,
    /** The menu showing now, or null. */
    request,
  };
}
