// Choose one value from a list: a button showing the current value, which
// opens a list with the chosen item ticked. Use it instead of a native
// <select>, whose list is drawn by the system and ignores the design.
// Renders .select-trigger, and a .select-list placed against it (components.css).
//
// Give `searchLabel` to put a filter field over a list too long to look
// through: the models of every provider, the currencies of the world.
//
// Keyboard follows the ARIA combobox: focus stays on the button, the arrow
// keys move the highlight, Enter / Space choose, Esc closes, a letter jumps to
// the next option that starts with it. With a filter field the focus is in it:
// letters and Space are typed there, and Esc empties it and then closes.
//
// `className` and `style` size the box; everything else (`id`, `name`,
// `aria-*`, `ref`, listeners) is for the button.
import type { SelectOption } from "@roku-ui/core";
import type { ComponentPropsWithRef } from "react";
import type { IconSource } from "../utils/icon";
import type { ListLabels } from "./SelectList";
import { createSelect, filterOptions } from "@roku-ui/core";
import { useId, useLayoutEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useLatest, useMergedRef, useOnce, usePresence, useStore } from "../utils/hooks";
import { cx, IconGlyph } from "../utils/icon";
import { SelectList } from "./SelectList";

export type { SelectOption } from "@roku-ui/core";

interface OwnProps<T extends string | number> extends ListLabels {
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
  icon?: IconSource;
  /** The value is a filter in effect: the button takes the fill of a chosen option. */
  set?: boolean;
  /** It cannot be opened now. */
  disabled?: boolean;
  /** The list was opened: the time to load options that are fetched when they are needed. */
  onOpen?: () => void;
}

export interface SelectProps<T extends string | number = string>
  extends
    OwnProps<T>,
    Omit<ComponentPropsWithRef<"button">, keyof OwnProps<T> | "children" | "type"> {}

/** The one layer there is while the list is open, and none while it is not. */
const opened = ["list"] as const;
const closed = [] as const;
const itself = (key: string): string => key;

export function Select<T extends string | number>({
  options,
  value,
  onValueChange,
  label,
  placeholder,
  searchLabel,
  loading,
  emptyLabel,
  size,
  wide,
  icon,
  set,
  align,
  disabled,
  onOpen,
  className,
  style,
  ref,
  onClick,
  onKeyDown,
  ...rest
}: SelectProps<T>) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const merged = useMergedRef(ref, trigger);
  const latest = useLatest({ options, value, searchLabel, disabled, onValueChange, onOpen });

  const select = useOnce(() =>
    createSelect<T>({
      id,
      root: () => root.current,
      list: () => layer.current,
      trigger: () => trigger.current,
      props: () => latest.current,
      onValueChange: (next) => latest.current.onValueChange(next),
      onOpen: () => latest.current.onOpen?.(),
    }),
  );
  const state = useStore(select.list.state);
  const query = useStore(select.query);
  const open = state.wanted;
  const { shown: layers, attach } = usePresence<string>("menu", open ? opened : closed, itself);

  const shown = useMemo(() => filterOptions(options, query), [options, query]);
  const count = shown.length;
  useLayoutEffect(() => select.list.countChanged(), [select, count]);

  const current = options.find((option) => option.value === value);

  return (
    // The blur of the list comes here too: React sends it up through the portal.
    <div
      ref={root}
      className={cx("anchor", wide && "anchor--wide", className)}
      style={style}
      onBlur={select.list.onFocusout}
    >
      <button
        {...rest}
        ref={merged}
        type="button"
        className={cx(
          "select-trigger",
          set && "is-set",
          wide && "select-trigger--field",
          size === "sm" && "select-trigger--sm",
          size === "lg" && "select-trigger--lg",
        )}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-label={label}
        aria-activedescendant={searchLabel === undefined ? select.list.activeId(state) : undefined}
        disabled={disabled}
        onClick={(event) => {
          onClick?.(event);
          select.toggle();
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          select.onKeydown(event);
        }}
      >
        {icon && <IconGlyph icon={icon} className="select-trigger__icon" />}
        <span className="select-trigger__value">{current?.label ?? placeholder ?? value}</span>
        <span className="select-trigger__chevron ri ri-chevron-down" aria-hidden="true" />
      </button>
      {layers.map(({ key }) =>
        createPortal(
          <SelectList
            select={select}
            shown={shown}
            value={value}
            root={root}
            layer={layer}
            attach={attach}
            label={label}
            searchLabel={searchLabel}
            loading={loading}
            emptyLabel={emptyLabel}
            align={align}
          />,
          document.body,
          key,
        ),
      )}
    </div>
  );
}
