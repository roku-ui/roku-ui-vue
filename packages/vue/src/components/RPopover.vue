<script setup lang="ts">
// A box that opens against a button and holds anything: a few settings, a
// filter form. Focus moves into it and Tab stays there; a press
// outside or Esc closes it and focus returns to the button. It starts on the
// element marked `data-autofocus`, else on the first field or button. For a list of
// actions use useMenu(); for choosing one value use <RSelect>;
// for a date, <RDatePicker>. Renders a
// .popover placed against the button (components.css).
import { ref, useId } from "vue";
import { useAnchored } from "../composables/anchored";
import { useFocusTrap } from "../composables/focus";
import { useLayer, useOutsidePress } from "../composables/layers";

const props = withDefaults(
  defineProps<{
    /** What the box is, for a screen reader: "Filters". */
    label?: string;
    /** Which edge of the button the box lines up with. */
    align?: "start" | "end";
    /** The wrapper fills the row (when the button inside does). */
    wide?: boolean;
  }>(),
  {
    align: "start",
  },
);

defineSlots<{
  /** The button that opens the box. Bind `attrs` to it and call `toggle` when it is pressed. */
  trigger: (props: {
    open: boolean;
    toggle: () => void;
    attrs: { "aria-expanded": boolean; "aria-controls": string; "aria-haspopup": "dialog" };
  }) => unknown;
  /** What the box holds. `close` closes it, e.g. after applying a choice. */
  default: (props: { close: () => void }) => unknown;
}>();

/** Whether the box is showing. Optional: without it the popover keeps its own state. */
const open = defineModel<boolean>("open", { default: false });

const id = useId();
const root = ref<HTMLElement>();
const layer = ref<HTMLElement>();

const { style } = useAnchored(open, root, layer, { align: () => props.align });
const { onKeydown: trapTab } = useFocusTrap(open, layer, {
  initialFocus: () => layer.value?.querySelector<HTMLElement>("[data-autofocus]"),
});
useLayer(open);
useOutsidePress(open, () => [root.value, layer.value], close);

function toggle(): void {
  open.value = !open.value;
}

function close(): void {
  open.value = false;
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    // Inside a dialog, only the popover closes.
    event.preventDefault();
    event.stopPropagation();
    close();
    return;
  }
  trapTab(event);
}
</script>

<template>
  <div ref="root" class="anchor" :class="{ 'anchor--wide': wide }">
    <slot
      name="trigger"
      :open="open"
      :toggle="toggle"
      :attrs="{ 'aria-expanded': open, 'aria-controls': id, 'aria-haspopup': 'dialog' as const }"
    />
    <Teleport to="body">
      <Transition name="menu">
        <div
          v-if="open"
          :id="id"
          ref="layer"
          class="popover floating"
          :style="style"
          role="dialog"
          :aria-label="label"
          tabindex="-1"
          @keydown="onKeydown"
        >
          <slot :close="close" />
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
