<script setup lang="ts">
// A code of a known length, one box a character: the code of a second factor,
// a pairing code. One <input> lies under the boxes, so pasting, the code the
// phone offers from a message, and a screen reader work as in any field.
// Renders .pin-field (components.css).
import { computed, nextTick, ref } from "vue";
import { useControlAttrs } from "../utils/attrs";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** What the code is, for a screen reader: "Code from your authenticator". */
    label: string;
    /** How many characters it has. */
    length?: number;
    /** Letters are taken too, not only digits. */
    letters?: boolean;
    /** Draw dots in place of the characters. */
    masked?: boolean;
    /** Nothing can be entered now: the code is being checked. */
    disabled?: boolean;
  }>(),
  {
    length: 6,
  },
);

const emit = defineEmits<{
  /** The last character was entered. Check the code here, with no button to press. */
  complete: [code: string];
}>();

/** The characters entered so far. */
const model = defineModel<string>({ required: true });

// `class` and `style` go to the box; everything else (name, id, aria-invalid, listeners) to the <input>.
const { box: boxAttrs, control: inputAttrs } = useControlAttrs();

const input = ref<HTMLInputElement>();
const focused = ref(false);

const characters = computed(() => model.value.slice(0, props.length));
/** The box the next character goes to; the last one once the code is full. */
const active = computed(() => Math.min(characters.value.length, props.length - 1));

function onInput(event: Event): void {
  const el = event.target as HTMLInputElement;
  const code = el.value
    .normalize("NFKC")
    .replaceAll(props.letters ? /[^\da-z]/gi : /\D/g, "")
    .slice(0, props.length);
  const before = model.value;
  el.value = code;
  model.value = code;
  // The parent may have kept other characters: the field holds what the boxes show.
  void nextTick(() => {
    if (el.value !== model.value) {
      el.value = model.value;
    }
  });
  if (code.length === props.length && code !== before) {
    void nextTick(() => emit("complete", code));
  }
}

/** The caret stays at the end: the boxes show one place to write. */
function toEnd(): void {
  const el = input.value;
  if (el && el.selectionStart === el.selectionEnd) {
    el.setSelectionRange(el.value.length, el.value.length);
  }
}

defineExpose({
  /** Put the keyboard in the field, after a wrong code was emptied. */
  focus: () => input.value?.focus(),
});
</script>

<template>
  <div class="pin-field" v-bind="boxAttrs">
    <input
      ref="input"
      autocomplete="one-time-code"
      v-bind="inputAttrs"
      class="pin-field__input"
      type="text"
      :inputmode="letters ? 'text' : 'numeric'"
      autocapitalize="off"
      spellcheck="false"
      :value="model"
      :aria-label="label"
      :disabled="disabled"
      @input="onInput"
      @select="toEnd"
      @click="toEnd"
      @keyup="toEnd"
      @focus="
        focused = true;
        toEnd();
      "
      @blur="focused = false"
    />
    <span
      v-for="index in length"
      :key="index"
      class="pin-field__box"
      :class="{ 'is-active': focused && index - 1 === active }"
      aria-hidden="true"
      >{{ characters[index - 1] === undefined ? "" : masked ? "•" : characters[index - 1] }}</span
    >
  </div>
</template>
