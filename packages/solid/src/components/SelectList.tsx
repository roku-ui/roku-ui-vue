// The list of a <Select>, for as long as it is on the page: it is still there
// while it leaves.
import type {
  LayerPosition,
  ListboxState,
  Select,
  SelectListProps,
  SelectOption,
} from "@roku-ui/core";
import { groupStarts, unplaced } from "@roku-ui/core";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";

interface Props<T extends string | number> extends SelectListProps {
  select: Select<T>;
  state: ListboxState;
  query: string;
  /** The options the filter leaves. */
  shown: readonly SelectOption<T>[];
  value: T | null;
  ref: (el: HTMLDivElement) => void;
}

export function SelectList<T extends string | number>(props: Props<T>) {
  let search: HTMLInputElement | undefined;
  const [position, setPosition] = createSignal<LayerPosition>(unplaced);
  const starts = createMemo(() => groupStarts(props.shown));
  const open = createMemo(() => props.state.wanted);
  const reveal = createMemo(() => props.state.reveal);

  createEffect(
    () => ({ open: open(), align: props.align, list: props.select.list }),
    ({ open, align, list }) => {
      if (open) {
        search?.focus();
        return list.attach({ align, onPlace: setPosition });
      }
    },
  );
  createEffect(
    () => ({ request: reveal(), list: props.select.list }),
    ({ request, list }) => list.reveal(request),
  );

  return (
    <div
      ref={props.ref}
      class="popover floating select-list"
      style={{ left: position().left, top: position().top, "min-width": position().minWidth }}
      onFocusOut={(event) => props.select.list.onFocusout(event)}
    >
      <Show when={props.searchLabel !== undefined}>
        <input
          ref={(el) => {
            search = el;
          }}
          value={props.query}
          class="input input--sm select-list__search"
          type="text"
          role="combobox"
          autocomplete="off"
          spellcheck="false"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls={props.select.list.id}
          aria-label={props.searchLabel}
          aria-activedescendant={props.select.list.activeId(props.state)}
          placeholder={props.searchLabel}
          onInput={(event) => props.select.setQuery(event.currentTarget.value)}
          onKeyDown={(event) => props.select.onKeydown(event)}
          onCompositionStart={() => props.select.ime.start()}
          onCompositionEnd={(event) => props.select.ime.end(event)}
        />
      </Show>
      {/* Not letting the press through keeps the focus where the keys are read: the button, or the filter field. */}
      <ul
        id={props.select.list.id}
        class="menu"
        style={props.state.font}
        role="listbox"
        aria-label={props.label}
        aria-busy={props.loading ? "true" : undefined}
        onMouseDown={(event) => event.preventDefault()}
      >
        <For each={props.shown} keyed={(option) => option.value}>
          {(option, index) => {
            const start = () => starts()[index()]!;
            const chosen = () => option().value === props.value;
            return (
              <>
                <Show when={start() === index()}>
                  <li
                    id={props.select.list.groupId(index())}
                    role="presentation"
                    class="menu__group"
                  >
                    {option().group}
                  </li>
                </Show>
                <li
                  id={props.select.list.optionId(index())}
                  role="option"
                  class={["menu__item", { "is-active": index() === props.state.active }]}
                  aria-selected={chosen() ? "true" : "false"}
                  aria-disabled={option().disabled ? "true" : undefined}
                  aria-describedby={start() === -1 ? undefined : props.select.list.groupId(start())}
                  onPointerMove={() => props.select.list.setActive(index())}
                  onClick={() => props.select.choose(option())}
                >
                  <Show
                    when={option().description}
                    fallback={<span class="menu__label">{option().label}</span>}
                  >
                    <span class="menu__text">
                      <span class="menu__label">{option().label}</span>
                      <span class="menu__description">{option().description}</span>
                    </span>
                  </Show>
                  <Show when={option().note}>
                    <span class="menu__note">{option().note}</span>
                  </Show>
                  <Show when={chosen()}>
                    <span class="menu__check ri ri-check" aria-hidden="true" />
                  </Show>
                </li>
              </>
            );
          }}
        </For>
      </ul>
      <Show
        when={props.loading}
        fallback={
          <Show when={props.shown.length === 0 && props.emptyLabel}>
            <p class="select-list__empty">{props.emptyLabel}</p>
          </Show>
        }
      >
        <p class="select-list__empty">
          <span class="spinner" aria-hidden="true" />
        </p>
      </Show>
    </div>
  );
}
