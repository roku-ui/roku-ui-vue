// The list that drops from a control: <RSelect>, <RMultiSelect>, <RCombobox>,
// <RTagField>, <RTimeField>. What it holds is theirs; how it opens, where it
// stands, which option is highlighted and when it closes is this, once.
import type { Listbox } from "@roku-ui/core";
import type { Ref } from "vue";
import { createCompositionGuard, createListbox, revealOption } from "@roku-ui/core";
import { computed, useId, watch } from "vue";
import { useAnchored } from "../composables/anchored";
import { useLayer, useOutsidePress } from "../composables/layers";
import { useStore } from "./store";

export interface ListboxOptions {
  /** The control the list drops from: it is placed against it, and a press in it is not a press outside. */
  root: Ref<HTMLElement | undefined>;
  /** The list, drawn in the body. */
  list: Ref<HTMLElement | undefined>;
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
  /** Which edge of the control the list lines up with. */
  align?: () => "start" | "end";
  /** Whether the control is disabled: its list does not open. */
  controlDisabled?: () => boolean;
  /** The button the list belongs to, which takes the focus back when the list closes with it inside. */
  trigger?: Ref<HTMLElement | undefined>;
  /** What else happens when the focus leaves the control and the list: the field's text is taken. */
  onLeave?: () => void;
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
  options: Pick<ListboxOptions, "root" | "list" | "count" | "when" | "align">,
) {
  const state = useStore(list.state);
  const wanted = computed({ get: () => state.value.wanted, set: list.setWanted });
  const open = computed(() => wanted.value && (options.when?.() ?? true));
  /** The highlighted option, or -1. */
  const active = computed({ get: () => state.value.active, set: list.setActive });
  /** The control's font, for the labels of a list drawn away from it. */
  const font = computed(() => state.value.font);

  const { style } = useAnchored(open, options.root, options.list, { align: options.align });
  useLayer(open);
  useOutsidePress(open, () => [options.root.value, options.list.value], list.hide);
  watch(options.count, list.countChanged);
  watch(
    () => state.value.reveal,
    (reveal) => {
      if (reveal) {
        revealOption(list.optionId(reveal.index), reveal.block);
      }
    },
    { flush: "post" },
  );

  return { ...list, wanted, open, active, font, style };
}
