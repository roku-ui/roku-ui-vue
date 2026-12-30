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
// `class` and `style` size the box; everything else (`id`, `name`,
// `aria-*`, `ref`, listeners) is for the button.
import type { SelectOwnProps } from "@roku-ui/core";
import type { ComponentProps } from "@solidjs/web";
import type { IconSource } from "../utils/icon";
import { createSelect } from "@roku-ui/core";
import { Portal } from "@solidjs/web";
import { createEffect, createMemo, createUniqueId, omit, Show, untrack } from "solid-js";
import { listen } from "../utils/events";
import { IconGlyph } from "../utils/icon";
import { createPresence, fromStore } from "../utils/primitives";
import { SelectList } from "./SelectList";

export type { SelectOption } from "@roku-ui/core";

export interface SelectProps<T extends string | number = string>
  extends
    SelectOwnProps<T, IconSource>,
    Omit<ComponentProps<"button">, keyof SelectOwnProps<T> | "children" | "type"> {}

export function Select<T extends string | number>(props: SelectProps<T>) {
  const rest = omit(
    props,
    "options",
    "value",
    "onValueChange",
    "label",
    "placeholder",
    "searchLabel",
    "loading",
    "emptyLabel",
    "size",
    "wide",
    "icon",
    "set",
    "align",
    "disabled",
    "onOpen",
    "class",
    "style",
    "ref",
    "onClick",
    "onMouseDown",
    "onKeyDown",
    "onKeyUp",
  );
  let root!: HTMLDivElement;
  let trigger!: HTMLButtonElement;
  let layer: HTMLDivElement | undefined;

  const select = createSelect<T>({
    id: createUniqueId(),
    root: () => root,
    list: () => layer,
    trigger: () => trigger,
    props: () => props,
    onValueChange: (next) => props.onValueChange(next),
    onOpen: () => props.onOpen?.(),
  });
  const { list } = select;
  const state = fromStore(list.state);
  const query = fromStore(select.query);
  const open = createMemo(() => state().wanted);
  const { shown: layers, attach } = createPresence(
    "menu",
    () => (open() ? ["list"] : []),
    (key) => key,
  );

  createEffect(layers, (drawn) => {
    // Not to keep a long list that is gone.
    if (drawn.length === 0) {
      layer = undefined;
    }
  });

  const shown = createMemo(() => select.shown(query()));
  // It looks at the options as they are now, and again only when they change, in place too.
  createEffect(
    () => [...shown()],
    () => untrack(list.countChanged),
  );
  createEffect(
    () => props.disabled,
    (disabled) => {
      if (disabled) {
        untrack(list.hide);
      }
    },
  );

  const current = () => props.options.find((option) => option.value === props.value);

  return (
    <div
      ref={(el) => {
        root = el;
      }}
      class={["anchor", { "anchor--wide": props.wide }, props.class]}
      style={props.style}
      onFocusOut={list.onFocusout}
    >
      <button
        {...rest}
        ref={[
          (el: HTMLButtonElement) => {
            trigger = el;
          },
          props.ref,
        ]}
        type="button"
        class={[
          "select-trigger",
          {
            "is-set": props.set,
            "select-trigger--field": props.wide,
            "select-trigger--sm": props.size === "sm",
            "select-trigger--lg": props.size === "lg",
          },
        ]}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open() ? "true" : "false"}
        aria-controls={list.id}
        aria-label={props.label}
        aria-activedescendant={props.searchLabel === undefined ? list.activeId(state()) : undefined}
        disabled={props.disabled}
        onClick={(event) => {
          listen(props.onClick, event);
          select.toggle();
        }}
        onMouseDown={(event) => {
          listen(props.onMouseDown, event);
          list.onTriggerMousedown(event);
        }}
        onKeyDown={(event) => {
          listen(props.onKeyDown, event);
          select.onKeydown(event);
        }}
        onKeyUp={(event) => {
          listen(props.onKeyUp, event);
          list.onTriggerKeyup(event);
        }}
      >
        <Show when={props.icon}>
          {(icon) => <IconGlyph icon={icon()} class="select-trigger__icon" />}
        </Show>
        <span class="select-trigger__value">
          {current()?.label ?? props.placeholder ?? props.value}
        </span>
        <span class="select-trigger__chevron ri ri-chevron-down" aria-hidden="true" />
      </button>
      <Show when={layers().length > 0}>
        <Portal>
          <SelectList
            select={select}
            state={state()}
            query={query()}
            shown={shown()}
            ref={(el) => {
              layer = el;
              attach("list", el);
            }}
            value={props.value}
            label={props.label}
            searchLabel={props.searchLabel}
            loading={props.loading}
            emptyLabel={props.emptyLabel}
            align={props.align}
          />
        </Portal>
      </Show>
    </div>
  );
}
