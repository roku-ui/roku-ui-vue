<script setup lang="ts">
// A colour as text, with a swatch that opens the colour picker of the system:
// the accent of a theme, the colour of a label. Renders .color-field
// (components.css).
//
// The value is `#rrggbb`. The short form and one without its `#` are taken
// and written out; what is no colour is dropped when the field is left.
import { computed, ref, watch } from "vue";
import { useControlAttrs } from "../utils/attrs";

defineOptions({ inheritAttrs: false });

withDefaults(
  defineProps<{
    /** What the colour is for, for a screen reader: "Accent". Both the field and the swatch carry it. */
    label: string;
    /** Shown while the field is empty. */
    placeholder?: string;
    /** `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. */
    size?: "sm" | "md" | "lg";
    /** Nothing can be entered now. */
    disabled?: boolean;
  }>(),
  {
    size: "md",
  },
);

/** The colour, as `#rrggbb`. Empty means none. */
const model = defineModel<string>({ required: true });

// `class` and `style` size the box; everything else (name, id, listeners) is for the text <input>.
const { box: boxAttrs, control: inputAttrs } = useControlAttrs();

const draft = ref(model.value);

/** `#rrggbb`, '' for nothing, undefined for what is no colour. */
function read(text: string): string | undefined {
  const plain = text.trim().replace(/^#/, "").toLowerCase();
  if (plain === "") {
    return "";
  }
  if (/^[\da-f]{6}$/.test(plain)) {
    return `#${plain}`;
  }
  return /^[\da-f]{3}$/.test(plain)
    ? `#${[...plain].map((digit) => digit + digit).join("")}`
    : undefined;
}

const picked = computed(() => read(model.value) || "#000000");

watch(model, (value) => {
  if (read(draft.value) !== read(value)) {
    draft.value = value;
  }
});

function onInput(event: Event): void {
  draft.value = (event.target as HTMLInputElement).value;
  const color = read(draft.value);
  // "#1f2" on the way to "#1f2937" waits until the field is left.
  if (color !== undefined && draft.value.trim().replace(/^#/, "").length !== 3) {
    model.value = color;
  }
}

function settle(): void {
  const color = read(draft.value);
  if (color !== undefined) {
    model.value = color;
  }
  draft.value = model.value;
}

function pick(event: Event): void {
  model.value = (event.target as HTMLInputElement).value;
  draft.value = model.value;
}
</script>

<template>
  <div class="color-field" v-bind="boxAttrs">
    <input
      class="color-field__swatch"
      :class="{ 'is-empty': !read(model) }"
      type="color"
      :value="picked"
      :aria-label="label"
      :disabled="disabled"
      @input="pick"
    />
    <input
      v-bind="inputAttrs"
      class="input"
      :class="{ 'input--sm': size === 'sm', 'input--lg': size === 'lg' }"
      type="text"
      autocomplete="off"
      spellcheck="false"
      :value="draft"
      :aria-label="label"
      :placeholder="placeholder"
      :disabled="disabled"
      @input="onInput"
      @change="settle"
    />
  </div>
</template>
