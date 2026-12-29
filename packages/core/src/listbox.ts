// The list that drops from a control. What it holds is the control's; how it
// opens, which option is highlighted and when it closes is this, once.
import type { Store } from "./store";
import { controlFont, nextWhere } from "./options";
import { createStore } from "./store";

type GetElement = () => HTMLElement | null | undefined;

export interface ListboxState {
  /** The list was asked for: it shows while `when` holds too. */
  wanted: boolean;
  /** The highlighted option, or -1. */
  active: number;
  /** The control's font, for the labels of a list drawn away from it. */
  font: Record<string, string> | undefined;
  /** An option to bring into view with `revealOption` once it is drawn: a new object each time it is asked for. */
  reveal: { index: number; block?: ScrollLogicalPosition } | undefined;
}

export interface ListboxOptions {
  /** What the ids of the options start with. */
  id: string;
  /** The control the list drops from. */
  root: GetElement;
  /** The list, drawn in the body. */
  list: GetElement;
  /** How many options the list shows now. */
  count: () => number;
  /** Whether the option at an index cannot be chosen. */
  disabled?: (index: number) => boolean;
  /** The label of the option at an index, for the letter keys. */
  label?: (index: number) => string;
  /** The option the list starts on, or -1 for the first: the chosen one. With it, options that arrive in an open list are highlighted too. */
  start?: () => number;
  /** The list is open only while this holds as well: while it has something to offer. */
  when?: () => boolean;
  /** Whether the control is disabled: its list does not open. */
  controlDisabled?: () => boolean;
  /** The button the list belongs to, which takes the focus back when the list closes with it inside. */
  trigger?: GetElement;
  /** What else happens when the focus leaves the control and the list: the field's text is taken. */
  onLeave?: () => void;
}

export interface Listbox {
  id: string;
  state: Store<ListboxState>;
  isOpen: () => boolean;
  optionId: (index: number) => string;
  groupId: (index: number) => string;
  /** The id of the highlighted option while the list was asked for: what `aria-activedescendant` names. */
  activeId: (state: ListboxState) => string | undefined;
  /** Open it, in the control's font. False when it was open already or the control is disabled. */
  show: () => boolean;
  /** Close, taking the focus back to the trigger when it was inside the list. */
  hide: () => void;
  setWanted: (wanted: boolean) => void;
  /** Mark an option without bringing it into view: the one under the pointer. */
  setActive: (index: number) => void;
  /** Highlight `index` and bring it into view, `center` to have the options around it in view too. */
  highlight: (index: number, block?: ScrollLogicalPosition) => void;
  /** Highlight where the list starts: at `start`, or the first option that can be chosen. */
  highlightStart: () => void;
  /** The next option that can be chosen from `from`, going by `step` and round the ends; -1 when there is none. */
  next: (from: number, step: 1 | -1) => number;
  /** Move the highlight by `step` from `from`, skipping options that cannot be chosen. */
  move: (from: number, step: 1 | -1) => void;
  /** Up or Down from where the highlight is: from none, Down goes to the first and Up to the last. */
  step: (down: boolean) => void;
  /** A letter typed on a list without a field: the next option whose label starts with it. */
  typeAhead: (char: string) => void;
  /** The focus left the control and the list: it closes. */
  onFocusout: (event: { relatedTarget: EventTarget | null }) => void;
  /** The number of options changed. To be called by the framework: options that arrive while the list is open are highlighted. */
  countChanged: () => void;
}

export function createListbox(options: ListboxOptions): Listbox {
  const { id } = options;
  const state = createStore<ListboxState>({
    wanted: false,
    active: -1,
    font: undefined,
    reveal: undefined,
  });
  const disabled = options.disabled ?? (() => false);

  function patch(change: Partial<ListboxState>): void {
    state.set({ ...state.get(), ...change });
  }

  const isOpen = (): boolean => state.get().wanted && (options.when?.() ?? true);

  function setWanted(wanted: boolean): void {
    if (wanted !== state.get().wanted) {
      patch({ wanted });
    }
  }

  function setActive(active: number): void {
    if (active !== state.get().active) {
      patch({ active });
    }
  }

  function show(): boolean {
    if (state.get().wanted || options.controlDisabled?.()) {
      return false;
    }
    patch({ wanted: true, font: controlFont(options.root()) });
    return true;
  }

  function hide(): void {
    if (isOpen() && options.list()?.contains(document.activeElement)) {
      options.trigger?.()?.focus();
    }
    setWanted(false);
  }

  function highlight(index: number, block?: ScrollLogicalPosition): void {
    patch({ active: index, reveal: { index, block } });
  }

  function next(from: number, step: 1 | -1): number {
    return nextWhere(options.count(), disabled, from, step);
  }

  function highlightStart(): void {
    const index = options.start?.() ?? -1;
    highlight(index === -1 ? next(-1, 1) : index);
  }

  function move(from: number, step: 1 | -1): void {
    const index = next(from, step);
    if (index !== -1) {
      highlight(index);
    }
  }

  const optionId = (index: number): string => `${id}-${index}`;

  return {
    id,
    state,
    isOpen,
    optionId,
    activeId: ({ wanted, active }) => (wanted && active !== -1 ? optionId(active) : undefined),
    groupId: (index) => `${id}-group-${index}`,
    show,
    hide,
    setWanted,
    setActive,
    highlight,
    highlightStart,
    next,
    move,
    step(down) {
      const { active } = state.get();
      move(active === -1 && !down ? 0 : active, down ? 1 : -1);
    },
    typeAhead(char) {
      const count = options.count();
      for (let at = 1; at <= count; at++) {
        const index = (state.get().active + at) % count;
        if (!disabled(index) && options.label?.(index).toLowerCase().startsWith(char)) {
          highlight(index);
          return;
        }
      }
    },
    onFocusout(event) {
      const to = event.relatedTarget as Node | null;
      if (!options.root()?.contains(to) && !options.list()?.contains(to)) {
        hide();
        options.onLeave?.();
      }
    },
    countChanged() {
      if (options.start && isOpen() && state.get().active === -1) {
        highlightStart();
      }
    },
  };
}
