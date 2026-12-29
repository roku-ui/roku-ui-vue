<script setup lang="ts">
// Where the person writes to an assistant: a text area that grows with the
// text, Enter to send, a send key, and a stop key while an answer is on its
// way. It guards the keys of an input method, so the Enter that picks a word
// in Chinese or Japanese does not send. Renders .composer (components.css).
import type { IconSource } from "../utils/icon";
import { createCompositionGuard } from "@roku-ui/core";
import { useTemplateRef } from "vue";
import { useAutosize } from "../composables/autosize";
import { vTooltip } from "../composables/tooltip";
import { useControlAttrs } from "../utils/attrs";
import { IconGlyph } from "../utils/icon";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** The accessible name of the text area, in the user's language: "Message". */
    label: string;
    /** What the send key does, in the user's language: its accessible name and tooltip. */
    sendLabel: string;
    /** The same for the stop key. Needed with `running`. */
    stopLabel?: string;
    /** Shown while the text area is empty. */
    placeholder?: string;
    /** An answer is on its way: the stop key shows, and Esc presses it. Sending stays possible; what a message sent meanwhile does is the app's choice. */
    running?: boolean;
    /** Nothing can be sent now. The text can still be written. */
    disabled?: boolean;
    /** Which key sends. `enter`: Enter sends and Shift+Enter breaks the line. `mod-enter`: Ctrl or ⌘ with Enter sends, Enter breaks the line (for long texts). */
    submitKey?: "enter" | "mod-enter";
    /** There is something to send besides the text, such as files attached in `top`: the send key works with the text empty, and `submit` carries `''`. */
    sendable?: boolean;
    /** An icon, a class or a component, of the send key, for a send that does something else while `running`: queue the message. */
    sendIcon?: IconSource;
  }>(),
  {
    stopLabel: undefined,
    placeholder: undefined,
    submitKey: "enter",
    sendIcon: "ri ri-arrow-up",
  },
);

const emit = defineEmits<{
  /** Send was asked for, with the text trimmed. The text area is emptied. */
  submit: [text: string];
  /** The stop key or Esc was pressed while `running`. */
  stop: [];
  /** Files were pasted or dropped on the composer. */
  files: [files: File[]];
  /** A key went down in the text area, before the composer acts on it. Call `preventDefault()` to take the key (a menu of commands open over the composer). Not sent for the keys of an input method. */
  keydown: [event: KeyboardEvent];
}>();

defineSlots<{
  /** Over the text: the attachments. */
  top?: () => unknown;
  /** The left of the row of controls: attach, the model, a mode. */
  tools?: () => unknown;
  /** Just before the send key. */
  actions?: () => unknown;
}>();

/** The text being written. */
const model = defineModel<string>({ required: true });

const input = useTemplateRef<HTMLTextAreaElement>("input");
const ime = createCompositionGuard();
// `class` and `style` go to the box; everything else (name, aria-*, data-*) to the text area.
const { box: boxAttrs, control: inputAttrs } = useControlAttrs();

// The class caps the height; past it the text area scrolls.
useAutosize(input, model);

function canSend(): boolean {
  return !props.disabled && (model.value.trim() !== "" || props.sendable);
}

function send(): void {
  if (canSend()) {
    const text = model.value.trim();
    model.value = "";
    emit("submit", text);
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (ime.composing(event)) {
    return;
  }
  emit("keydown", event);
  if (event.defaultPrevented) {
    return;
  }
  if (event.key === "Enter") {
    const mod = event.ctrlKey || event.metaKey;
    if (props.submitKey === "enter" ? !event.shiftKey && !mod && !event.altKey : mod) {
      event.preventDefault();
      send();
    }
  }
  // Shift+Esc is left alone: a page binds it to come back to the composer.
  else if (event.key === "Escape" && !event.shiftKey && props.running) {
    event.preventDefault();
    emit("stop");
  }
}

function take(files: FileList | undefined, event: Event): void {
  if (files && files.length > 0) {
    event.preventDefault();
    emit("files", [...files]);
  }
}

function onDragover(event: DragEvent): void {
  if (event.dataTransfer?.types.includes("Files")) {
    event.preventDefault();
  }
}

defineExpose({
  /** Puts the caret in the text area. */
  focus: () => input.value?.focus(),
  /** The text area itself: to place the caret, or scroll it, from the app. */
  textarea: input,
});
</script>

<template>
  <div
    v-bind="boxAttrs"
    class="composer"
    @dragover="onDragover"
    @drop="take($event.dataTransfer?.files, $event)"
  >
    <div v-if="$slots.top" class="composer__top">
      <slot name="top" />
    </div>
    <textarea
      v-bind="inputAttrs"
      ref="input"
      v-model="model"
      class="composer__input"
      rows="1"
      :aria-label="label"
      :placeholder="placeholder"
      @keydown="onKeydown"
      @compositionstart="ime.start"
      @compositionend="ime.end"
      @paste="take($event.clipboardData?.files, $event)"
    />
    <div class="composer__bar">
      <div class="composer__tools">
        <slot name="tools" />
      </div>
      <slot name="actions" />
      <button
        v-if="running"
        v-tooltip="stopLabel"
        type="button"
        class="icon-btn icon-btn--filled icon-btn--round"
        :aria-label="stopLabel"
        aria-keyshortcuts="Escape"
        @click="emit('stop')"
      >
        <span class="ri ri-stop" aria-hidden="true" />
      </button>
      <!-- aria-disabled, not disabled: the key keeps its place in the tab order while the text is empty. -->
      <button
        v-tooltip="sendLabel"
        type="button"
        class="icon-btn icon-btn--primary icon-btn--round"
        :aria-label="sendLabel"
        :aria-disabled="!canSend()"
        @click="send"
      >
        <IconGlyph :icon="sendIcon" />
      </button>
    </div>
  </div>
</template>
