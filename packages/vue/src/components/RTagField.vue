<script setup lang="ts">
// Several short values typed into one field, each becoming a tag: the labels
// of a note, the addresses a message goes to, the hosts a key is allowed on.
// Use it where any value may be added; to pick several from a fixed list, use
// <RMultiSelect>. With `options` it offers values as they are typed, as
// <RCombobox> does. Renders .tag-field, and a .menu placed against it
// (components.css).
//
// Enter or a comma makes the text a tag; text pasted with commas or lines
// becomes several. Backspace in the empty field takes the last tag back into
// it; each tag has its own button to remove it. A value already there, or one
// `validate` refuses, is not added and stays in the field to be corrected.
import { computed, nextTick, ref, watch } from "vue";
import { useControlAttrs } from "../utils/attrs";
import { useListbox } from "../utils/listbox";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** What the tags are, for a screen reader: "Labels", "Recipients". */
    label: string;
    /** Names the button on each tag that removes it: "Remove". The tag says which. */
    removeLabel: string;
    /** Shown while there is no tag and no text. */
    placeholder?: string;
    /** Values offered under the field as they are typed. Any other value can still be added. */
    options?: readonly string[];
    /** The most tags it takes; the field is hidden once they are there. */
    max?: number;
    /** Whether a value may become a tag: `(value) => value.includes('@')`. One refused stays in the field, marked invalid. */
    validate?: (value: string) => boolean;
    /** `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. */
    size?: "sm" | "md" | "lg";
    /** Nothing can be added or removed now. */
    disabled?: boolean;
  }>(),
  {
    size: "md",
  },
);

/** The tags, in the order they were added. */
const model = defineModel<string[]>({ required: true });

const root = ref<HTMLElement>();
const input = ref<HTMLInputElement>();
const list = ref<HTMLElement>();
const text = ref("");
const invalid = ref(false);

// `class` and `style` size the box; everything else (name, id, listeners) is for the <input>.
const { box: boxAttrs, control: inputAttrs } = useControlAttrs();

const full = computed(() => props.max !== undefined && model.value.length >= props.max);

/** The options not taken yet that hold what is typed. */
const shown = computed(() => {
  const typed = text.value.trim().toLowerCase();
  const taken = new Set(model.value);
  return (props.options ?? []).filter(
    (option) => !taken.has(option) && option.toLowerCase().includes(typed),
  );
});

const { id, open, active, activeId, font, style, ime, optionId, show, hide, step, onFocusout } =
  useListbox({
    root,
    list,
    rows: () => shown.value.map((label) => ({ label })),
    when: () => !full.value && shown.value.length > 0,
    onLeave: () => commit(),
  });

// At once, so that a text changed and marked in one go stays marked.
watch(
  text,
  () => {
    invalid.value = false;
  },
  { flush: "sync" },
);

// The field is hidden once it is full, and would take the focus with it.
watch(full, async (on) => {
  if (on && input.value && document.activeElement === input.value) {
    await nextTick();
    [...root.value!.querySelectorAll<HTMLElement>(".tag-field__remove")].at(-1)?.focus();
  }
});

function tagId(index: number): string {
  return `${id}-tag-${index}`;
}

/** Make tags of these values. Returns the ones refused. */
function add(values: string[]): string[] {
  const next = [...model.value];
  const refused: string[] = [];
  for (const raw of values) {
    const value = raw.trim();
    if (!value) {
      continue;
    }
    if (
      next.includes(value) ||
      (props.max !== undefined && next.length >= props.max) ||
      props.validate?.(value) === false
    ) {
      refused.push(value);
      continue;
    }
    next.push(value);
  }
  if (next.length !== model.value.length) {
    model.value = next;
  }
  return refused;
}

/** What stands in the field becomes a tag, or stays there marked. */
function commit(): void {
  // In a text already refused, a comma still stands between values.
  const refused = add(invalid.value ? text.value.split(",") : [text.value]);
  text.value = refused.join(",");
  invalid.value = refused.length > 0;
}

function remove(index: number): void {
  if (props.disabled) {
    return;
  }
  model.value = model.value.filter((_, at) => at !== index);
  void nextTick(() => input.value?.focus());
}

function choose(option: string): void {
  add([option]);
  text.value = "";
  active.value = -1;
  input.value?.focus();
}

function onInput(event: Event): void {
  const value = (event.target as HTMLInputElement).value;
  // A comma typed ends a tag; the text after it starts the next.
  if (value.includes(",") && !ime.composing(event as KeyboardEvent)) {
    const parts = value.split(",");
    const rest = parts.pop()!;
    const refused = add(parts);
    text.value = [...refused, rest].join(",");
    invalid.value = refused.length > 0;
  } else {
    text.value = value;
  }
  active.value = -1;
  if (!props.disabled) {
    show();
  }
}

function onPaste(event: ClipboardEvent): void {
  const pasted = event.clipboardData?.getData("text") ?? "";
  if (!/[,\n]/.test(pasted)) {
    return;
  }
  event.preventDefault();
  const refused = add(pasted.split(/[,\n]/));
  if (refused.length > 0) {
    text.value = [text.value, ...refused].filter(Boolean).join(",");
    invalid.value = true;
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (ime.composing(event)) {
    return;
  }
  switch (event.key) {
    case "Enter": {
      const option = open.value ? shown.value[active.value] : undefined;
      // Making a tag is not sending the form.
      if (option !== undefined) {
        event.preventDefault();
        choose(option);
      } else if (text.value.trim()) {
        event.preventDefault();
        commit();
      }
      break;
    }
    case "Backspace": {
      // Held to empty the field, it stops there.
      if (text.value === "" && model.value.length > 0 && !props.disabled && !event.repeat) {
        event.preventDefault();
        // The last tag comes back to be corrected.
        text.value = model.value.at(-1)!;
        model.value = model.value.slice(0, -1);
      }
      break;
    }
    case "ArrowDown":
    case "ArrowUp": {
      if (!props.options?.length) {
        break;
      }
      event.preventDefault();
      show();
      step(event.key === "ArrowDown");
      break;
    }
    case "Escape": {
      if (open.value) {
        event.preventDefault();
        event.stopPropagation();
        hide();
      }
      break;
    }
  }
}

/** A press on the box, between the tags, goes to the field. */
function onBoxDown(event: MouseEvent): void {
  if (event.target === root.value) {
    event.preventDefault();
    input.value?.focus();
  }
}
</script>

<template>
  <div
    ref="root"
    class="tag-field"
    :class="{ 'tag-field--sm': size === 'sm', 'tag-field--lg': size === 'lg' }"
    v-bind="boxAttrs"
    :aria-disabled="disabled || undefined"
    @mousedown="onBoxDown"
    @focusout="onFocusout"
  >
    <span v-for="(tag, index) in model" :key="tag" class="tag-field__tag">
      <span :id="tagId(index)">{{ tag }}</span>
      <button
        type="button"
        class="tag-field__remove"
        :aria-label="removeLabel"
        :aria-describedby="tagId(index)"
        :disabled="disabled"
        @click="remove(index)"
      >
        <span class="ri ri-x" aria-hidden="true" />
      </button>
    </span>
    <input
      v-show="!full"
      v-bind="inputAttrs"
      ref="input"
      class="tag-field__input"
      type="text"
      autocomplete="off"
      enterkeyhint="enter"
      :value="text"
      :role="options?.length ? 'combobox' : undefined"
      :aria-autocomplete="options?.length ? 'list' : undefined"
      :aria-expanded="options?.length ? open : undefined"
      :aria-controls="options?.length ? id : undefined"
      :aria-activedescendant="activeId"
      :aria-label="label"
      :aria-invalid="invalid || (inputAttrs['aria-invalid'] as boolean | undefined)"
      :placeholder="model.length === 0 ? placeholder : undefined"
      :disabled="disabled"
      @input="onInput"
      @keydown="onKeydown"
      @paste="onPaste"
      @compositionstart="ime.start"
      @compositionend="ime.end"
    />
    <Teleport to="body">
      <Transition name="menu">
        <!-- mousedown.prevent keeps focus in the field, so typing goes on. -->
        <ul
          v-if="open"
          :id="id"
          ref="list"
          class="popover menu floating"
          :style="[style, font]"
          role="listbox"
          :aria-label="label"
          @mousedown.prevent
        >
          <li
            v-for="(option, index) in shown"
            :id="optionId(index)"
            :key="option"
            role="option"
            class="menu__item"
            :class="{ 'is-active': index === active }"
            aria-selected="false"
            @pointermove="active = index"
            @click="choose(option)"
          >
            <span class="menu__label">{{ option }}</span>
          </li>
        </ul>
      </Transition>
    </Teleport>
  </div>
</template>
