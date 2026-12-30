import type { KeyPress } from "./events";
import type { CompositionGuard } from "./ime";
import type { Listbox, ListboxOptions } from "./listbox";
import type { Store } from "./store";
import { createCompositionGuard } from "./ime";
import { createListbox } from "./listbox";
import { filterOptions } from "./options";
import { createStore } from "./store";

export interface SelectOption<V extends string | number = string> {
  value: V;
  label: string;
  /** A quiet note after the label. */
  note?: string;
  /** A line under the label that says what choosing it means. For options whose names do not say it; a fact beside the name is a `note`. */
  description?: string;
  /** The heading it stands under: neighbours naming the same group share one. */
  group?: string;
  /** Other words a filter field finds it by, which are not shown: the id of a model, the code of a currency. */
  keywords?: readonly string[];
  disabled?: boolean;
}

/** The props of a select that are about its list. */
export interface SelectListProps {
  /** The options are on their way: a spinner in the list, after those that are here. */
  loading?: boolean;
  /** Puts a field over the list that narrows it to the options containing what is typed. Its accessible name and placeholder, in the user's language: "Search models". */
  searchLabel?: string;
  /** Shown in place of the list when the filter matches nothing, in the user's language: "No match". */
  emptyLabel?: string;
  /** What is being chosen, for a screen reader: "Sort by", "Language". */
  label: string;
  /** Which edge of the button the list lines up with. */
  align?: "start" | "end";
}

/** The props of a select, where a framework writes `value` and `onValueChange`. */
export interface SelectOwnProps<T extends string | number, Icon = string> extends SelectListProps {
  /** What can be chosen, in order. */
  options: readonly SelectOption<T>[];
  /** The chosen value. `null` means none is chosen: the placeholder shows. */
  value: T | null;
  onValueChange: (value: T) => void;
  /** Shown on the button when the value matches no option. */
  placeholder?: string;
  /** `sm` fits a narrow place: a sidebar, the heading row of a card; `lg` a form that stands alone. */
  size?: "sm" | "md" | "lg";
  /** Fills the row and reads like an input: for a form field. */
  wide?: boolean;
  /** An icon before the value: a class or a component. */
  icon?: Icon;
  /** The value is a filter in effect: the button takes the fill of a chosen option. */
  set?: boolean;
  /** It cannot be opened now. */
  disabled?: boolean;
  /** The list was opened: the time to load options that are fetched when they are needed. */
  onOpen?: () => void;
}

export interface SelectSetup<T extends string | number> extends Pick<
  ListboxOptions,
  "id" | "root" | "list"
> {
  trigger: () => HTMLElement | null | undefined;
  /** The props as they are now: read at each event. */
  props: () => Pick<SelectOwnProps<T, unknown>, "options" | "value" | "searchLabel" | "disabled">;
  onValueChange: (value: T) => void;
  /** The list was opened. */
  onOpen?: () => void;
}

export interface Select<T extends string | number> {
  list: Listbox;
  /** What is typed in the filter field. */
  query: Store<string>;
  setQuery: (query: string) => void;
  /** The options the filter leaves. */
  shown: (query?: string) => readonly SelectOption<T>[];
  choose: (option: SelectOption<T>) => void;
  toggle: () => void;
  /** The keys of the button, or of the filter field when there is one. */
  onKeydown: (event: KeyPress) => void;
  /** For the filter field: `compositionstart` and `compositionend`. */
  ime: CompositionGuard;
}

/** The keys that belong to a filter field: Space is typed, Home and End move the caret. */
const fieldKeys = new Set([" ", "Home", "End"]);

/**
 * A button that opens a list to choose one value from, as an ARIA combobox: the
 * focus stays on the button, or in the filter field, and the keys move a
 * highlight.
 */
export function createSelect<T extends string | number>(setup: SelectSetup<T>): Select<T> {
  const query = createStore("");
  const ime = createCompositionGuard();
  const searchable = (): boolean => setup.props().searchLabel !== undefined;
  const shown = (words = query.get()): readonly SelectOption<T>[] =>
    filterOptions(setup.props().options, words);

  const list = createListbox({
    id: setup.id,
    root: setup.root,
    list: setup.list,
    trigger: setup.trigger,
    rows: () => shown(),
    // While a filter is typed, its best match.
    start: () =>
      query.get() ? -1 : shown().findIndex((option) => option.value === setup.props().value),
    controlDisabled: () => Boolean(setup.props().disabled),
  });

  function setQuery(words: string): void {
    if (words !== query.get()) {
      query.set(words);
      // What was highlighted may be gone: start again from the first match.
      list.highlightStart();
    }
  }

  function show(): void {
    if (!list.show()) {
      return;
    }
    setup.onOpen?.();
    query.set("");
    list.highlightStart();
  }

  function choose(option: SelectOption<T>): void {
    if (option.disabled) {
      return;
    }
    setup.onValueChange(option.value);
    list.hide();
  }

  /** The keys of an open list, but for Tab and the letters. */
  const keys: Record<string, () => void> = {
    ArrowDown: () => list.step(true),
    ArrowUp: () => list.step(false),
    Home: () => list.move(-1, 1),
    End: () => list.move(shown().length, -1),
    Enter: () => {
      const option = shown()[list.state.get().active];
      if (option) {
        choose(option);
      }
    },
    // The button's own click would close and reopen the list.
    " ": () => keys.Enter!(),
    Escape: () => (query.get() ? setQuery("") : list.hide()),
  };

  return {
    list,
    query,
    setQuery,
    shown,
    choose,
    toggle: () => (list.isOpen() ? list.hide() : show()),
    ime,
    onKeydown(event) {
      if (ime.composing(event)) {
        return;
      }
      if (!list.isOpen()) {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          show();
        }
        return;
      }
      if (searchable() && fieldKeys.has(event.key)) {
        return;
      }
      if (event.key === " ") {
        list.takeSpace(event);
      }
      if (Object.hasOwn(keys, event.key)) {
        event.preventDefault();
        if (event.key === "Escape") {
          event.stopPropagation();
        }
        keys[event.key]!();
      } else if (event.key === "Tab") {
        // The list is at the end of <body>: go on from the button instead.
        list.hide();
      } else if (
        !searchable() &&
        event.key.length === 1 &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        list.typeAhead(event.key.toLowerCase());
      }
    },
  };
}
