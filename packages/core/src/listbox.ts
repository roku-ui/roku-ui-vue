// The list that drops from a control. What it holds is the control's; how it
// opens, which option is highlighted and when it closes is this, once.
import type { KeyPress } from "./events";
import type { AttachOptions } from "./layer";
import type { Store } from "./store";
import { attachLayer } from "./layer";
import { controlFont, nextEnabled, revealOption } from "./options";
import { createStore } from "./store";

type GetElement = () => HTMLElement | null | undefined;

export interface ListboxState {
  /** The list was asked for: it shows while `when` holds too. */
  wanted: boolean;
  /** The highlighted option, or -1. */
  active: number;
  /** The control's font, for the labels of a list drawn away from it. */
  font: Record<string, string> | undefined;
  /** An option to bring into view with `reveal` once it is drawn: a new object each time it is asked for. */
  reveal: { index: number; block?: ScrollLogicalPosition } | undefined;
}

export interface ListboxOptions {
  /** What the ids of the options start with. */
  id: string;
  /** The control the list drops from. */
  root: GetElement;
  /** The list, drawn in the body. */
  list: GetElement;
  /** The options the list shows now. `label` is for the letter keys; by its `value` the highlighted one is found again when they change. */
  rows: () => readonly { value?: string | number; label?: string; disabled?: boolean }[];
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
  /** The id of the highlighted option while the list is open: what `aria-activedescendant` names. */
  activeId: (state: ListboxState) => string | undefined;
  /** Open it, in the control's font, with the focus on the trigger. False when it was open already or the control is disabled. */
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
  /** Move the highlight by `step` from `from`, skipping options that cannot be chosen. */
  move: (from: number, step: 1 | -1) => void;
  /** Up or Down from where the highlight is: from none, Down goes to the first and Up to the last. */
  step: (down: boolean) => void;
  /** A letter typed on a list without a field: the next option whose label starts with it. */
  typeAhead: (char: string) => void;
  /** Space chose an option: the button under the focus is not to be pressed by it as well. */
  takeSpace: (event: Pick<KeyPress, "preventDefault">) => void;
  /** For the `keyup` of the button: Firefox presses it when Space is let go, though its going down was prevented. */
  onTriggerKeyup: (event: Pick<KeyPress, "key" | "preventDefault">) => void;
  /** For the `mousedown` of the button: where a press gives it no focus, as in Safari, the open list would lose its own, close, and be opened again by the click. */
  onTriggerMousedown: (event: Pick<Event, "preventDefault">) => void;
  /** The focus left the control and the list: it closes. */
  onFocusout: (event: { relatedTarget: EventTarget | null }) => void;
  /** Bring the option `state` asks for into view, once it is drawn. */
  reveal: (request: ListboxState["reveal"]) => void;
  /** Place the list against the control, and close it at a press outside both, once it is drawn. Returns what lets go of it. */
  attach: (options: Pick<AttachOptions, "align" | "onPlace">) => () => void;
  /** The options changed. To be called by the framework: in an open list the highlight stays on its option, and starts again when that is gone or there was none. */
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

  /** The value of the highlighted option. */
  let marked: string | number | undefined;
  /** Space went down on an option and was not let go yet. */
  let spaceTaken = false;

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
    marked = options.rows()[active]?.value;
    if (active !== state.get().active) {
      patch({ active });
    }
  }

  function show(): boolean {
    if (state.get().wanted || options.controlDisabled?.()) {
      return false;
    }
    patch({ wanted: true, font: controlFont(options.root()) });
    // Safari gives a pressed button no focus, and the keys are read there.
    options.trigger?.()?.focus();
    return true;
  }

  function hide(): void {
    if (isOpen() && options.list()?.contains(document.activeElement)) {
      options.trigger?.()?.focus();
    }
    setWanted(false);
  }

  function highlight(index: number, block?: ScrollLogicalPosition): void {
    marked = options.rows()[index]?.value;
    patch({ active: index, reveal: { index, block } });
  }

  function highlightStart(): void {
    const index = options.start?.() ?? -1;
    highlight(index === -1 ? nextEnabled(options.rows(), -1, 1) : index);
  }

  function move(from: number, step: 1 | -1): void {
    const index = nextEnabled(options.rows(), from, step);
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
    activeId: ({ wanted, active }) =>
      wanted && (options.when?.() ?? true) && active !== -1 ? optionId(active) : undefined,
    groupId: (index) => `${id}-group-${index}`,
    show,
    hide,
    setWanted,
    setActive,
    highlight,
    highlightStart,
    move,
    step(down) {
      const { active } = state.get();
      move(active === -1 && !down ? 0 : active, down ? 1 : -1);
    },
    typeAhead(char) {
      const rows = options.rows();
      const { active } = state.get();
      for (let at = 1; at <= rows.length; at++) {
        const index = (active + at) % rows.length;
        const row = rows[index]!;
        if (!row.disabled && row.label?.toLowerCase().startsWith(char)) {
          highlight(index);
          return;
        }
      }
    },
    takeSpace(event) {
      event.preventDefault();
      spaceTaken = true;
    },
    onTriggerKeyup(event) {
      if (event.key === " " && spaceTaken) {
        event.preventDefault();
        spaceTaken = false;
      }
    },
    onTriggerMousedown(event) {
      if (isOpen()) {
        event.preventDefault();
      }
    },
    onFocusout(event) {
      spaceTaken = false;
      const to = event.relatedTarget as Node | null;
      if (!options.root()?.contains(to) && !options.list()?.contains(to)) {
        hide();
        options.onLeave?.();
      }
    },
    reveal(request) {
      if (request) {
        revealOption(optionId(request.index), request.block);
      }
    },
    attach: ({ align, onPlace }) =>
      attachLayer({
        anchor: options.root()!,
        layer: options.list()!,
        align,
        onPlace,
        onOutside: hide,
      }),
    countChanged() {
      if (!isOpen()) {
        return;
      }
      const rows = options.rows();
      const { active } = state.get();
      const index =
        active === -1 || marked === undefined
          ? active
          : rows.findIndex((row) => row.value === marked);
      if (index !== -1 && index < rows.length) {
        setActive(index);
      } else if (options.start) {
        highlightStart();
      } else {
        setActive(-1);
      }
    },
  };
}
