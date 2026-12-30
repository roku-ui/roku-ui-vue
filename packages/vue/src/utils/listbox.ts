// The list that drops from a control: <RSelect>, <RMultiSelect>, <RCombobox>,
// <RTagField>, <RTimeField>. What it holds is theirs; how it opens, where it
// stands, which option is highlighted and when it closes is this, once.
import type { ListboxOptions as CoreListboxOptions, Listbox } from "@roku-ui/core";
import type { Ref } from "vue";
import { createCompositionGuard, createListbox } from "@roku-ui/core";
import { computed, useId, watch } from "vue";
import { useAnchored } from "../composables/anchored";
import { useLayer, useOutsidePress } from "../composables/layers";
import { useStore } from "./store";

export interface ListboxOptions extends Omit<
  CoreListboxOptions,
  "id" | "root" | "list" | "trigger"
> {
  /** The control the list drops from: it is placed against it, and a press in it is not a press outside. */
  root: Ref<HTMLElement | undefined>;
  /** The list, drawn in the body. */
  list: Ref<HTMLElement | undefined>;
  /** Which edge of the control the list lines up with. */
  align?: () => "start" | "end";
  /** The button the list belongs to, which takes the focus back when the list closes with it inside. */
  trigger?: Ref<HTMLElement | undefined>;
}

export function useListbox(options: ListboxOptions) {
  const list = createListbox({
    ...options,
    id: useId(),
    root: () => options.root.value,
    list: () => options.list.value,
    trigger: () => options.trigger?.value,
  });
  return { ...bindListbox(list, options), ime: createCompositionGuard() };
}

/** What a list of the core is to a component: its state as refs, and its place on the page. */
export function bindListbox(
  list: Listbox,
  options: Pick<ListboxOptions, "root" | "list" | "rows" | "when" | "align" | "controlDisabled">,
) {
  const state = useStore(list.state);
  const wanted = computed({ get: () => state.value.wanted, set: list.setWanted });
  const open = computed(() => wanted.value && (options.when?.() ?? true));
  /** The highlighted option, or -1. */
  const active = computed({ get: () => state.value.active, set: list.setActive });
  /** The control's font, for the labels of a list drawn away from it. */
  const font = computed(() => state.value.font);

  /** The id of the highlighted option while the list is open: for `aria-activedescendant`. */
  const activeId = computed(() => list.activeId(state.value));

  const { style } = useAnchored(open, options.root, options.list, { align: options.align });
  useLayer(open);
  useOutsidePress(open, () => [options.root.value, options.list.value], list.hide);
  // A new array each time: options may be added to the same one.
  watch(() => [...options.rows()], list.countChanged);
  watch(
    () => options.controlDisabled?.(),
    (disabled) => {
      if (disabled) {
        list.hide();
      }
    },
  );
  watch(() => state.value.reveal, list.reveal, { flush: "post" });

  return { ...list, wanted, open, active, activeId, font, style };
}
