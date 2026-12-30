<script setup lang="ts">
// A modal dialog: a titled box over a scrim, in the middle of the window; or
// with `placement` a drawer at its side, or a sheet rising from the bottom
// (what a phone uses in place of a popover). It moves focus inside when it
// opens, keeps Tab there, closes on Esc or a press on the scrim, and gives
// focus back when it closes. Renders .overlay-backdrop and .dialog
// (components.css).
//
// A dialog with parts, or a filter over all of it, puts them in the `header`
// slot, between the title and the close button.
//
// Focus starts on the element marked `data-autofocus`, else on the first
// field or button of the body, else of the footer.
import { computed, ref, useId } from "vue";
import { focusableIn } from "../composables/focus";
import { vTooltip } from "../composables/tooltip";
import { useModal } from "../utils/modal";

const props = withDefaults(
  defineProps<{
    /** The dialog's name: its heading, and what a screen reader announces. */
    title: string;
    /** A sentence under the title that says what it is about; a screen reader reads it after the title. */
    description?: string;
    /** `sm` for a short question, `lg` for a form with several fields, `xl` for something read at length: a preview, a table, a diff, `full` for the whole window. */
    size?: "sm" | "md" | "lg" | "xl" | "full";
    /** Where it sits: the middle of the window, a drawer the height of the window at its `right` or `left`, or a sheet at the `bottom`. */
    placement?: "center" | "right" | "left" | "bottom";
    /** Name of the close button in the header, in the user's language. Without it there is no close button. */
    closeLabel?: string;
    /** Whether Esc and a press on the scrim close it. Turn off while a submission is in flight. */
    dismissible?: boolean;
    /** `alertdialog` for a question that interrupts and must be answered. */
    role?: "dialog" | "alertdialog";
  }>(),
  {
    size: "md",
    placement: "center",
    dismissible: true,
    role: "dialog",
  },
);

const emit = defineEmits<{
  /** The user dismissed it (Esc, scrim or close button), after `open` turned false. */
  close: [];
}>();

defineSlots<{
  /** The body. It scrolls when taller than the window. */
  default?: () => unknown;
  /** What stands in the header after the title: the tabs of the dialog, a filter over all of it, a count. It fills the row up to the close button, and wraps where there is no room. */
  header?: () => unknown;
  /** The actions, right-aligned: the main one last. */
  footer?: () => unknown;
}>();

/** Whether the dialog is showing. */
const open = defineModel<boolean>("open", { required: true });

const titleId = useId();
const descriptionId = useId();
const panel = ref<HTMLElement | null>(null);
const body = ref<HTMLElement | null>(null);
const footer = ref<HTMLElement | null>(null);
const isOpen = computed(() => open.value);

const { onKeydown: trapTab } = useModal(isOpen, panel, {
  initialFocus: () =>
    panel.value?.querySelector<HTMLElement>("[data-autofocus]") ??
    (body.value && focusableIn(body.value)[0]) ??
    (footer.value && focusableIn(footer.value)[0]) ??
    panel.value,
});

function close(): void {
  // Its buttons and its scrim can be pressed again while it leaves.
  if (!open.value) {
    return;
  }
  open.value = false;
  emit("close");
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    // A dialog over a dialog: only the top one closes.
    event.stopPropagation();
    if (props.dismissible) {
      event.preventDefault();
      close();
    }
    return;
  }
  trapTab(event);
}

function onBackdropPress(event: MouseEvent): void {
  if (event.target !== event.currentTarget) {
    return;
  }
  // The browser would take the focus to the page, out of the dialog or from where it goes back to.
  event.preventDefault();
  if (props.dismissible) {
    close();
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="overlay">
      <div
        v-if="open"
        class="overlay-backdrop"
        :class="placement === 'center' ? undefined : `overlay-backdrop--${placement}`"
        @mousedown="onBackdropPress"
      >
        <div
          ref="panel"
          class="dialog"
          :class="[
            {
              'dialog--sm': size === 'sm',
              'dialog--lg': size === 'lg',
              'dialog--xl': size === 'xl',
              'dialog--full': size === 'full',
            },
            placement === 'center' ? undefined : `dialog--${placement}`,
          ]"
          :role="role"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="description ? descriptionId : undefined"
          tabindex="-1"
          @keydown="onKeydown"
        >
          <header class="dialog__header">
            <h2 :id="titleId" class="dialog__title">
              {{ title }}
            </h2>
            <div v-if="$slots.header" class="dialog__tools">
              <slot name="header" />
            </div>
            <button
              v-if="closeLabel"
              v-tooltip="closeLabel"
              type="button"
              class="icon-btn"
              :aria-label="closeLabel"
              @click="close"
            >
              <span class="ri ri-x" aria-hidden="true" />
            </button>
          </header>
          <div ref="body" class="dialog__body">
            <p v-if="description" :id="descriptionId" class="dialog__text dialog__description">
              {{ description }}
            </p>
            <slot />
          </div>
          <footer v-if="$slots.footer" ref="footer" class="dialog__footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
