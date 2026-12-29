// The list of a <Select>, for as long as it is on the page: it is still there
// while it leaves.
import type { LayerPosition, Presence, Select, SelectOption } from "@roku-ui/core";
import type { RefObject } from "react";
import { attachLayer, groupStarts, revealOption, unplaced } from "@roku-ui/core";
import { Fragment, useCallback, useLayoutEffect, useRef, useState } from "react";
import { useMergedRef, useStore } from "../utils/hooks";
import { cx } from "../utils/icon";

/** The props of a <Select> that are about its list. */
export interface ListLabels {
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

interface SelectListProps<T extends string | number> extends ListLabels {
  select: Select<T>;
  /** The options the filter leaves. */
  shown: readonly SelectOption<T>[];
  value: T | null;
  /** What the list is placed against. */
  root: RefObject<HTMLElement | null>;
  layer: RefObject<HTMLDivElement | null>;
  attach: Presence<string>["attach"];
}

export function SelectList<T extends string | number>({
  select,
  shown,
  value,
  root,
  layer,
  attach,
  label,
  searchLabel,
  loading,
  emptyLabel,
  align,
}: SelectListProps<T>) {
  const { list } = select;
  const state = useStore(list.state);
  const query = useStore(select.query);
  const { wanted: open, active, font, reveal } = state;
  const search = useRef<HTMLInputElement>(null);
  const present = useCallback((el: HTMLElement | null) => attach("list", el), [attach]);
  const merged = useMergedRef(layer, present);
  const [position, setPosition] = useState<LayerPosition>(unplaced);

  useLayoutEffect(() => {
    if (open) {
      return attachLayer({
        anchor: root.current!,
        layer: layer.current!,
        place: () => ({ align }),
        onPlace: setPosition,
        onOutside: list.hide,
      });
    }
  }, [open, align, list, root, layer]);
  useLayoutEffect(() => {
    if (open) {
      search.current?.focus();
    }
  }, [open]);
  useLayoutEffect(() => {
    if (reveal) {
      revealOption(list.optionId(reveal.index), reveal.block);
    }
  }, [list, reveal]);

  const starts = groupStarts(shown);

  return (
    <div ref={merged} className="popover floating select-list" style={position}>
      {searchLabel !== undefined && (
        <input
          ref={search}
          value={query}
          className="input input--sm select-list__search"
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls={list.id}
          aria-label={searchLabel}
          aria-activedescendant={list.activeId(state)}
          placeholder={searchLabel}
          onChange={(event) => select.setQuery(event.target.value)}
          onKeyDown={select.onKeydown}
          onCompositionStart={select.ime.start}
          onCompositionEnd={select.ime.end}
        />
      )}
      {/* Not letting the press through keeps the focus where the keys are read: the button, or the filter field. */}
      <ul
        id={list.id}
        className="menu"
        style={font}
        role="listbox"
        aria-label={label}
        aria-busy={loading || undefined}
        onMouseDown={(event) => event.preventDefault()}
      >
        {shown.map((option, index) => (
          <Fragment key={option.value}>
            {starts[index] === index && (
              <li id={list.groupId(index)} role="presentation" className="menu__group">
                {option.group}
              </li>
            )}
            <li
              id={list.optionId(index)}
              role="option"
              className={cx("menu__item", index === active && "is-active")}
              aria-selected={option.value === value}
              aria-disabled={option.disabled || undefined}
              aria-describedby={starts[index] === -1 ? undefined : list.groupId(starts[index]!)}
              onPointerMove={() => list.setActive(index)}
              onClick={() => select.choose(option)}
            >
              {option.description ? (
                <span className="menu__text">
                  <span className="menu__label">{option.label}</span>
                  <span className="menu__description">{option.description}</span>
                </span>
              ) : (
                <span className="menu__label">{option.label}</span>
              )}
              {option.note && <span className="menu__note">{option.note}</span>}
              {option.value === value && (
                <span className="menu__check ri ri-check" aria-hidden="true" />
              )}
            </li>
          </Fragment>
        ))}
      </ul>
      {loading ? (
        <p className="select-list__empty">
          <span className="spinner" aria-hidden="true" />
        </p>
      ) : (
        shown.length === 0 && emptyLabel && <p className="select-list__empty">{emptyLabel}</p>
      )}
    </div>
  );
}
