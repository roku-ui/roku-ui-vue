<script setup lang="ts">
// Renders the question asked through useConfirm(), and the field of its
// prompt(). Mount it once, near the
// root of the app. The library carries no text of its own, so the two default
// button labels are given here, in the user's language.
import type { ActiveConfirm } from "../composables/confirm";
import { createCompositionGuard } from "@roku-ui/core";
import { computed, shallowRef, useTemplateRef, watch } from "vue";
import { needsText, useConfirm } from "../composables/confirm";
import RDialog from "./RDialog.vue";

defineProps<{
  /** Default label of the button that goes ahead: "Confirm". */
  confirmLabel: string;
  /** Default label of the button that backs out: "Cancel". */
  cancelLabel: string;
}>();

const { active, accept, cancel } = useConfirm();

// What the dialog shows. It outlives `active` so the text stays while the dialog fades out.
const shown = shallowRef<ActiveConfirm | null>(active.value);
watch(active, (value) => {
  if (value) {
    shown.value = value;
  }
});

const field = useTemplateRef<HTMLInputElement>("field");
const no = useTemplateRef<HTMLButtonElement>("no");
const yes = useTemplateRef<HTMLButtonElement>("yes");

// A question that takes the place of another finds the dialog open, with the focus where that one left it.
watch(
  () => active.value?.id,
  (id, before) => {
    if (id !== undefined && before !== undefined) {
      (field.value ?? (shown.value?.danger ? no : yes).value)?.focus();
    }
  },
  { flush: "post" },
);

const ime = createCompositionGuard();

/** Nothing typed yet in a field that needs an answer. */
const waiting = computed(() => needsText(shown.value));

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Enter" && !ime.composing(event)) {
    event.preventDefault();
    void accept();
  }
}

const open = computed({
  get: () => active.value !== null,
  set: (value) => {
    if (!value) {
      cancel();
    }
  },
});
</script>

<template>
  <RDialog
    v-model:open="open"
    :title="shown?.title ?? ''"
    :description="shown?.message"
    size="sm"
    :role="shown?.field ? 'dialog' : 'alertdialog'"
    :dismissible="!shown?.working"
  >
    <label v-if="shown?.field" class="field">
      <span class="field__label">{{ shown.field.label }}</span>
      <input
        ref="field"
        v-model="shown.field.text"
        class="input"
        type="text"
        autocomplete="off"
        data-autofocus
        :placeholder="shown.field.placeholder"
        :maxlength="shown.field.maxlength"
        @focus="($event.target as HTMLInputElement).select()"
        @keydown="onKeydown"
        @compositionstart="ime.start"
        @compositionend="ime.end"
      />
    </label>
    <template #footer>
      <!-- A destructive action starts on cancel, so a stray Enter deletes nothing. While the
           work is under way they do nothing, but are not `disabled`: a browser takes the
           focus from a disabled button, and Tab would then go on in the page behind. -->
      <button
        ref="no"
        type="button"
        class="btn btn--ghost"
        :data-autofocus="shown?.danger ? '' : undefined"
        :aria-disabled="shown?.working || undefined"
        @click="cancel"
      >
        {{ shown?.cancelLabel ?? cancelLabel }}
      </button>
      <button
        ref="yes"
        type="button"
        class="btn"
        :class="shown?.danger ? 'btn--danger' : 'btn--primary'"
        :data-autofocus="shown?.danger || shown?.field ? undefined : ''"
        :disabled="waiting"
        :aria-disabled="shown?.working || undefined"
        :aria-busy="shown?.working || undefined"
        @click="accept"
      >
        <span v-if="shown?.working" class="spinner" aria-hidden="true" />
        {{ shown?.confirmLabel ?? confirmLabel }}
      </button>
    </template>
  </RDialog>
</template>
