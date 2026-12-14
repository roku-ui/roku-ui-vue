<script setup lang="ts">
// Where the person writes to an assistant: a text area that grows with the
// text, Enter to send, a send key, and a stop key while an answer is on its
// way. It guards the keys of an input method, so the Enter that picks a word
// in Chinese or Japanese does not send. Renders .composer (components.css).
import { nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { createCompositionGuard } from '../utils/ime'

const props = withDefaults(defineProps<{
  /** The accessible name of the text area, in the user's language: "Message". */
  label: string
  /** What the send key does, in the user's language: its accessible name and tooltip. */
  sendLabel: string
  /** The same for the stop key. Needed with `running`. */
  stopLabel?: string
  /** Shown while the text area is empty. */
  placeholder?: string
  /** An answer is on its way: the stop key shows, and Esc presses it. Sending stays possible; what a message sent meanwhile does is the app's choice. */
  running?: boolean
  /** Nothing can be sent now. The text can still be written. */
  disabled?: boolean
  /** Which key sends. `enter`: Enter sends and Shift+Enter breaks the line. `mod-enter`: Ctrl or ⌘ with Enter sends, Enter breaks the line (for long texts). */
  submitKey?: 'enter' | 'mod-enter'
}>(), {
  stopLabel: undefined,
  placeholder: undefined,
  submitKey: 'enter',
})

const emit = defineEmits<{
  /** Send was asked for, with the text trimmed. The text area is emptied. */
  submit: [text: string]
  /** The stop key or Esc was pressed while `running`. */
  stop: []
  /** Files were pasted or dropped on the composer. */
  files: [files: File[]]
  /** A key went down in the text area, before the composer acts on it. Call `preventDefault()` to take the key (a menu of commands open over the composer). Not sent for the keys of an input method. */
  keydown: [event: KeyboardEvent]
}>()

defineSlots<{
  /** Over the text: the attachments. */
  top?: () => unknown
  /** The left of the row of controls: attach, the model, a mode. */
  tools?: () => unknown
  /** Just before the send key. */
  actions?: () => unknown
}>()

/** The text being written. */
const model = defineModel<string>({ required: true })

const input = useTemplateRef<HTMLTextAreaElement>('input')
const ime = createCompositionGuard()

function fit(): void {
  const el = input.value
  if (el) {
    // The class caps the height; past it the text area scrolls.
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }
}

watch(model, () => void nextTick(fit))
onMounted(fit)

function canSend(): boolean {
  return !props.disabled && model.value.trim() !== ''
}

function send(): void {
  if (canSend()) {
    const text = model.value.trim()
    model.value = ''
    emit('submit', text)
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (ime.composing(event)) {
    return
  }
  emit('keydown', event)
  if (event.defaultPrevented) {
    return
  }
  if (event.key === 'Enter') {
    const mod = event.ctrlKey || event.metaKey
    if (props.submitKey === 'enter' ? !event.shiftKey && !mod && !event.altKey : mod) {
      event.preventDefault()
      send()
    }
  }
  else if (event.key === 'Escape' && props.running) {
    event.preventDefault()
    emit('stop')
  }
}

function take(files: FileList | undefined, event: Event): void {
  if (files && files.length > 0) {
    event.preventDefault()
    emit('files', [...files])
  }
}

function onDragover(event: DragEvent): void {
  if (event.dataTransfer?.types.includes('Files')) {
    event.preventDefault()
  }
}

defineExpose({
  /** Puts the caret in the text area. */
  focus: () => input.value?.focus(),
})
</script>

<template>
  <div
    class="composer"
    @dragover="onDragover"
    @drop="take($event.dataTransfer?.files, $event)"
  >
    <div
      v-if="$slots.top"
      class="composer__top"
    >
      <slot name="top" />
    </div>
    <textarea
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
        type="button"
        class="icon-btn icon-btn--filled icon-btn--round"
        :aria-label="stopLabel"
        :title="stopLabel"
        aria-keyshortcuts="Escape"
        @click="emit('stop')"
      >
        <span
          class="ri ri-stop"
          aria-hidden="true"
        />
      </button>
      <!-- aria-disabled, not disabled: the key keeps its place in the tab order while the text is empty. -->
      <button
        type="button"
        class="icon-btn icon-btn--primary icon-btn--round"
        :aria-label="sendLabel"
        :title="sendLabel"
        :aria-disabled="!canSend()"
        @click="send"
      >
        <span
          class="ri ri-arrow-up"
          aria-hidden="true"
        />
      </button>
    </div>
  </div>
</template>
