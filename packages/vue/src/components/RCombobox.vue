<script setup lang="ts" generic="O extends ComboboxOption">
// A text field that offers values: what is typed is the value, and a list
// under the field suggests ones to pick. Use it where a value outside the list
// is still a valid answer: the id of a model, a path, a tag. Where only the
// listed values are valid, use <RSelect>. Use it instead of an <input> with a
// <datalist>, whose list is drawn by the system and ignores the design.
// Renders .combobox, and a .menu placed against it (components.css).
//
// Keyboard follows the ARIA combobox with a list: focus stays in the field,
// the arrow keys open the list and move the highlight, Enter takes the
// highlighted value, Esc closes. Nothing is highlighted until an arrow key is
// pressed, so Enter on typed text keeps the text.
//
// It is also the field that finds a person or a thing on the server:
// `filter` off, the `option` slot for a picture beside the name, and
// `keepText` where choosing goes somewhere instead of filling the field in.
import type { IconSource } from "../utils/icon";
import { groupStarts, nextEnabled } from "@roku-ui/core";
import { computed, onMounted, ref, watch } from "vue";
import { useControlAttrs } from "../utils/attrs";
import { IconGlyph } from "../utils/icon";
import { useListbox } from "../utils/listbox";

export interface ComboboxOption {
  /** What tells it from the others, and what is put in the field when it is chosen, unless there is a `label`. */
  value: string;
  /** What is read in the list and put in the field in place of `value`, where that is an id: names that two people may share. */
  label?: string;
  /** A quiet note after the value. */
  note?: string;
  /** The heading it stands under: neighbours naming the same group share one. */
  group?: string;
  disabled?: boolean;
}

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** The values on offer, in order: plain strings, or objects to add a note or disable one. An object may carry more, for the `option` slot and `select`. */
    options: readonly (string | O)[];
    /** What is being entered, for a screen reader: "Model", "Path". */
    label: string;
    /** Shown while the field is empty. */
    placeholder?: string;
    /** `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. */
    size?: "sm" | "md" | "lg";
    /** Narrow the list to the options containing what was typed. Turn it off when the app narrows them itself (a search on the server). */
    filter?: boolean;
    /** The options are on their way: a spinner at the foot of the list. For a search on the server, with `filter` off. */
    loading?: boolean;
    /** Said in the list when nothing matches what was typed: "No such model. It is used as typed." Without it the list closes. */
    emptyLabel?: string;
    /** Said at the foot of the list for as long as it is set, in place of `emptyLabel`: that the search failed. It waits while `loading`. */
    message?: string;
    /** An icon before the text, a class or a component, in place of the arrow at the end: a magnifier, for a field that searches. */
    icon?: IconSource;
    /** Highlight the first option when the list opens and when other options arrive, so Enter takes it. For a field that only picks: Enter no longer keeps the text. Nothing is highlighted while `loading`, when the options are still those of the text before. */
    autoHighlight?: boolean;
    /** What was typed stays in the field when an option is chosen: for one that opens a page or inserts something, which is done at `select`. */
    keepText?: boolean;
    /** Open the list when the field gets the focus, not only at a press or a key: for one that has something to offer before anything is typed. */
    openOnFocus?: boolean;
    /** Take the focus when it is mounted. With `openOnFocus` the list opens too. */
    autofocus?: boolean;
    /** Nothing can be entered now. */
    disabled?: boolean;
  }>(),
  {
    size: "md",
    filter: true,
  },
);

const emit = defineEmits<{
  /** The list was asked for: the time to load options that are fetched when they are needed. */
  open: [];
  /** An option was chosen: the whole of it, as it was given; a plain string comes as `{ value }`. The list has closed. */
  select: [option: O];
}>();

defineSlots<{
  /** The inside of an option, in place of its label and note: a picture, a name, a count. */
  option?: (props: { option: O; active: boolean }) => unknown;
}>();

/** The text in the field. */
const model = defineModel<string>({ required: true });

const root = ref<HTMLElement>();
const field = ref<HTMLInputElement>();
const list = ref<HTMLElement>();
// The list is narrowed only by what was typed since it opened: opening it on a
// field that already holds a value shows every option, not just that one.
const typed = ref(false);
/** The option chosen last: of two with the same label, the one the text stands for. */
const chosen = ref<string>();
/** The highlight was moved by hand, so it is left where it is. */
let moved = false;
/** The window lost the focus, not the field: it coming back is no reason to open. */
let away = false;

// `class` and `style` size the box; everything else (name, id, spellcheck, listeners) is for the <input>.
const { box: boxAttrs, control: inputAttrs } = useControlAttrs();

function textOf(option: O): string {
  return option.label ?? option.value;
}

const shown = computed<O[]>(() => {
  const all = props.options.map((option) =>
    typeof option === "string" ? ({ value: option } as O) : option,
  );
  const text = model.value.trim().toLowerCase();
  if (!props.filter || !typed.value || !text) {
    return all;
  }
  // The name of a group finds everything under it.
  return all.filter((option) =>
    `${textOf(option)} ${option.group ?? ""}`.toLowerCase().includes(text),
  );
});
const starts = computed(() => groupStarts(shown.value));
/** The index of the option the text stands for, or -1: none, or several with that label and none of them chosen here. */
const current = computed(() => {
  if (props.keepText) {
    return -1;
  }
  const same = [...shown.value.keys()].filter(
    (index) => textOf(shown.value[index]!) === model.value,
  );
  return (
    same.find((index) => shown.value[index]!.value === chosen.value) ??
    (same.length === 1 ? same[0]! : -1)
  );
});
const saysEmpty = computed(
  () =>
    Boolean(props.emptyLabel) &&
    !props.loading &&
    !props.message &&
    typed.value &&
    model.value.trim() !== "" &&
    shown.value.length === 0,
);

const {
  id,
  open,
  active,
  activeId,
  font,
  style,
  ime,
  optionId,
  groupId,
  show: drop,
  hide,
  highlight,
  move,
  step,
  onFocusout,
} = useListbox({
  root,
  list,
  rows: () => shown.value,
  // With nothing to offer or to say there is no list: the field is a plain text field.
  when: () => shown.value.length > 0 || props.loading || Boolean(props.message) || saysEmpty.value,
  controlDisabled: () => props.disabled,
});

function show(): void {
  // Asked for by typing, and with nothing to offer: it opens as if it had not been.
  if (!open.value) {
    hide();
  }
  if (drop()) {
    typed.value = false;
    active.value = -1;
    moved = false;
    emit("open");
  }
}

// After the list has looked for the highlighted option among the new ones.
watch([open, shown, () => props.loading, () => props.autoHighlight], () => {
  if (!open.value || !props.autoHighlight || (moved && active.value !== -1)) {
    return;
  }
  const first = props.loading ? -1 : nextEnabled(shown.value, -1, 1);
  if (first === -1) {
    active.value = -1;
  } else {
    highlight(first);
  }
});

function choose(option: O): void {
  if (option.disabled) {
    return;
  }
  if (!props.keepText) {
    chosen.value = option.value;
    model.value = textOf(option);
  }
  hide();
  emit("select", option);
}

/**
 * The text as it is typed. Not a listener beside `v-model`: a browser lets Vue
 * draw between two listeners, and the highlight of the new options would be
 * taken away again.
 */
const text = computed({
  get: () => model.value,
  set(value) {
    typed.value = true;
    active.value = -1;
    moved = false;
    model.value = value;
    if (drop()) {
      emit("open");
    }
  },
});

function onFocus(): void {
  if (props.openOnFocus && !away) {
    show();
  }
  away = false;
}

function onLeave(event: FocusEvent): void {
  away = document.activeElement === field.value;
  onFocusout(event);
}

function point(index: number): void {
  active.value = index;
  moved = true;
}

onMounted(() => {
  if (props.autofocus) {
    field.value?.focus();
  }
});

function onKeydown(event: KeyboardEvent): void {
  // The keys of an input method choose a word, not an option.
  if (ime.composing(event)) {
    return;
  }
  switch (event.key) {
    case "ArrowDown":
    case "ArrowUp": {
      event.preventDefault();
      const down = event.key === "ArrowDown";
      if (open.value) {
        step(down);
      } else {
        show();
        // Start from the value the field holds, when it is one of the options.
        if (current.value === -1) {
          move(down ? -1 : 0, down ? 1 : -1);
        } else {
          highlight(current.value);
        }
      }
      moved = true;
      break;
    }
    case "Enter": {
      const option = open.value ? shown.value[active.value] : undefined;
      if (option) {
        // Taking a value is not sending the form.
        event.preventDefault();
        choose(option);
      } else if (!props.autoHighlight) {
        hide();
      }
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
    case "Tab": {
      hide();
      break;
    }
  }
}
</script>

<template>
  <div ref="root" class="combobox" v-bind="boxAttrs" @focusout="onLeave">
    <span v-if="icon" class="combobox__icon"><IconGlyph :icon="icon" /></span>
    <input
      ref="field"
      v-bind="inputAttrs"
      v-model="text"
      class="input"
      :class="{ 'input--sm': size === 'sm', 'input--lg': size === 'lg' }"
      type="text"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="id"
      :aria-label="label"
      :aria-activedescendant="activeId"
      :placeholder="placeholder"
      :disabled="disabled"
      @focus="onFocus"
      @click="show"
      @keydown="onKeydown"
      @compositionstart="ime.start"
      @compositionend="ime.end"
    />
    <span v-if="!icon" class="combobox__chevron ri ri-chevron-down" aria-hidden="true" />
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
          :aria-busy="loading || undefined"
          @mousedown.prevent
        >
          <template v-for="(option, index) in shown" :key="option.value">
            <li
              v-if="starts[index] === index"
              :id="groupId(index)"
              role="presentation"
              class="menu__group"
            >
              {{ option.group }}
            </li>
            <li
              :id="optionId(index)"
              role="option"
              class="menu__item"
              :class="{ 'is-active': index === active }"
              :aria-selected="index === current"
              :aria-disabled="option.disabled || undefined"
              :aria-describedby="starts[index] === -1 ? undefined : groupId(starts[index]!)"
              @pointermove="point(index)"
              @click="choose(option)"
            >
              <slot name="option" :option="option" :active="index === active">
                <span class="menu__label">{{ textOf(option) }}</span>
                <span v-if="option.note" class="menu__note">{{ option.note }}</span>
              </slot>
              <span v-if="index === current" class="menu__check ri ri-check" aria-hidden="true" />
            </li>
          </template>
          <li
            v-if="loading || message || saysEmpty"
            class="menu__item"
            role="option"
            aria-selected="false"
            aria-disabled="true"
          >
            <span v-if="loading" class="spinner" aria-hidden="true" />
            <span v-else class="menu__label">{{ message || emptyLabel }}</span>
          </li>
        </ul>
      </Transition>
    </Teleport>
  </div>
</template>
