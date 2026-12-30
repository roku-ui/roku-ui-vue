<script setup lang="ts">
// Text that is edited where it stands: the title of a page, the name of a row.
// It reads as text; a press turns it into a field. Enter or leaving the field
// keeps what was typed, Esc puts the old text back. In a form, where a field is
// expected, use an .input. Renders .editable (components.css).
//
// It takes the type around it, so a heading wraps it: <h1><REditable …/></h1>.
// Call `edit()` on its ref to start from elsewhere, such as "Rename" in a menu.
import { createCompositionGuard } from "@roku-ui/core";
import { nextTick, ref } from "vue";

const props = defineProps<{
  /** What the text is, for a screen reader: "Title", "Name". */
  label: string;
  /** Shown while there is no text. */
  placeholder?: string;
  /** The text may be emptied. Without it, an emptied field puts the old text back. */
  clearable?: boolean;
  /** The most characters it takes. */
  maxlength?: number;
  /** It can only be read now. */
  disabled?: boolean;
}>();

const emit = defineEmits<{
  /** The field was left without a change: Esc, or the same text. */
  cancel: [];
}>();

/** The text. It changes when the edit is kept, not at each key. */
const model = defineModel<string>({ required: true });

const editing = ref(false);
const draft = ref("");
/** The text as it was when the field opened. */
let opened = "";
const field = ref<HTMLInputElement>();
const button = ref<HTMLButtonElement>();
const ime = createCompositionGuard();

async function edit(): Promise<void> {
  if (props.disabled || editing.value) {
    return;
  }
  opened = model.value;
  draft.value = opened;
  editing.value = true;
  await nextTick();
  field.value?.focus();
  field.value?.select();
}

/** Out of the field; `refocus` when the keyboard ended it, and the focus would be lost with the field. */
async function leave(keep: boolean, refocus: boolean): Promise<void> {
  // Taking the field away blurs it: that is not a second end.
  if (!editing.value) {
    return;
  }
  editing.value = false;
  const text = draft.value.trim();
  // A field left as it was changes nothing, though the text may have changed meanwhile.
  if (keep && draft.value !== opened && text !== model.value && (text || props.clearable)) {
    model.value = text;
  } else {
    emit("cancel");
  }
  if (refocus) {
    await nextTick();
    button.value?.focus();
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (ime.composing(event)) {
    return;
  }
  if (event.key === "Enter" || event.key === "Escape") {
    // Inside a form or a dialog, only the edit ends.
    event.preventDefault();
    event.stopPropagation();
    void leave(event.key === "Enter", true);
  }
}

defineExpose({
  /** Turn the text into the field, its text selected. */
  edit,
});
</script>

<template>
  <span class="editable">
    <input
      v-if="editing"
      ref="field"
      v-model="draft"
      class="editable__input"
      type="text"
      autocomplete="off"
      :aria-label="label"
      :placeholder="placeholder"
      :maxlength="maxlength"
      @keydown="onKeydown"
      @blur="leave(true, false)"
      @compositionstart="ime.start"
      @compositionend="ime.end"
    />
    <button
      v-else
      ref="button"
      type="button"
      class="editable__text"
      :class="{ 'editable__text--empty': !model }"
      :aria-label="model ? `${label}: ${model}` : label"
      :disabled="disabled"
      @click="edit"
    >
      {{ model || placeholder }}
    </button>
  </span>
</template>
