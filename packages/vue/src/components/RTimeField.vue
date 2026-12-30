<script setup lang="ts">
// A time of day: when a job runs, the hours a shop is open, the time beside
// an <RDatePicker>. Use it instead of an <input type="time">, which each
// browser draws and steps in its own way. Renders .time-field, and a .menu
// placed against it (components.css).
//
// The time is typed as it comes ("930", "9:30", "21.30", "9:30 pm") or picked
// from a list of the times every `step` minutes. The value is `HH:MM` on a
// 24-hour clock (`HH:MM:SS` with `seconds`), or `null` while the field is
// empty; it is shown in the way of `locale`, or of the page (9:30 PM, 21:30). A time outside `min` and `max`
// is brought back to them when the field is left. Up / Down open the list and
// move in it, Enter takes the time, Esc closes the list.
import { computed, nextTick, ref, watch } from "vue";
import { useControlAttrs } from "../utils/attrs";
import { dateLocale } from "../utils/dates";
import { useListbox } from "../utils/listbox";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** What the time is, for a screen reader: "Start time". */
    label: string;
    /** Shown while the field is empty. */
    placeholder?: string;
    /** Minutes between the times the list offers; a typed time can be any minute. */
    step?: number;
    /** The earliest time, `HH:MM` or `HH:MM:SS`. */
    min?: string;
    /** The latest time, `HH:MM` or `HH:MM:SS`. */
    max?: string;
    /** The time is to the second: a lap, the moment in a log. The value is then `HH:MM:SS`, and the seconds are typed after the minutes ("9:30:15", "93015"); the list still offers whole minutes. */
    seconds?: boolean;
    /** Language the time is written in, e.g. `en-US` for 9:30 PM. Defaults to the page's. */
    locale?: string;
    /** `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. */
    size?: "sm" | "md" | "lg";
    /** Nothing can be entered now. */
    disabled?: boolean;
  }>(),
  {
    step: 30,
    size: "md",
  },
);

/** The time as `HH:MM` (with `seconds`, `HH:MM:SS`), on a 24-hour clock; `null` while the field is empty. */
const model = defineModel<string | null>({ required: true });

const root = ref<HTMLElement>();
const list = ref<HTMLElement>();
/** The highlight was moved with the keys since the field was typed in: Enter takes it. */
const navigated = ref(false);

// `class` and `style` size the box; everything else (name, id, listeners) is for the <input>.
const { box: boxAttrs, control: inputAttrs } = useControlAttrs();

const day = 24 * 60 * 60;

/** The seconds since midnight of `HH:MM` or `HH:MM:SS`. */
function secondsOf(time: string | null | undefined): number | undefined {
  const match = time?.match(/^(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) {
    return undefined;
  }
  const [hours, minutes, seconds] = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
  return hours < 24 && minutes < 60 && seconds < 60
    ? (hours * 60 + minutes) * 60 + seconds
    : undefined;
}

const two = (part: number): string => String(part).padStart(2, "0");

function timeOf(seconds: number): string {
  const hours = `${two(Math.floor(seconds / 3600))}:${two(Math.floor(seconds / 60) % 60)}`;
  return props.seconds ? `${hours}:${two(seconds % 60)}` : hours;
}

/** Without `seconds`, a time is a whole minute. */
function whole(seconds: number): number {
  return props.seconds ? seconds : seconds - (seconds % 60);
}

const low = computed(() => secondsOf(props.min) ?? 0);
const high = computed(() => whole(secondsOf(props.max) ?? day - 1));

const format = computed(
  () =>
    new Intl.DateTimeFormat(dateLocale(props.locale), {
      hour: "numeric",
      minute: "2-digit",
      second: props.seconds ? "2-digit" : undefined,
      timeZone: "UTC",
    }),
);

function written(time: string | null | undefined): string {
  const seconds = secondsOf(time);
  return seconds === undefined ? "" : format.value.format(Date.UTC(2000, 0, 1, 0, 0, seconds));
}

/** What a time is typed as: the hours, minutes and seconds, with a word for the morning or the afternoon. In seconds since midnight. */
function read(text: string): number | null | undefined {
  // Without spaces: some languages write one inside the word for the half of the day, "p. m.".
  let plain = text.normalize("NFKC").replaceAll(/\s/g, "").toLowerCase();
  if (plain === "") {
    return null;
  }
  const after = /p\.?m?\.?|午後|下午|오후/.test(plain);
  const before = /a\.?m?\.?|午前|上午|오전/.test(plain);
  plain = plain.replaceAll(/[ap]\.?m?\.?|午前|午後|上午|下午|오전|오후/g, "");
  let hours: number;
  let minutes = 0;
  let seconds = 0;
  // 5分7秒: the seconds follow the minutes as after a colon.
  const parts = plain
    .replace(/分(?=\d)/, ":")
    .match(/^(\d{1,2})(?:[:.h時点](\d{1,2})?分?(?:[:.m](\d{1,2})秒?)?)?$/);
  if (parts) {
    hours = Number(parts[1]);
    minutes = Number(parts[2] ?? 0);
    seconds = Number(parts[3] ?? 0);
  } else if (/^\d{3,4}$/.test(plain)) {
    hours = Number(plain.slice(0, -2));
    minutes = Number(plain.slice(-2));
  } else if (props.seconds && /^\d{5,6}$/.test(plain)) {
    hours = Number(plain.slice(0, -4));
    minutes = Number(plain.slice(-4, -2));
    seconds = Number(plain.slice(-2));
  } else {
    return undefined;
  }
  if (after || before) {
    if (hours < 1 || hours > 12) {
      return undefined;
    }
    hours = (hours % 12) + (after ? 12 : 0);
  }
  return hours < 24 && minutes < 60 && seconds < 60
    ? whole((hours * 60 + minutes) * 60 + seconds)
    : undefined;
}

/** What is in the field: the time written out, or what is being typed. */
const draft = ref(written(model.value));

/** Show the time, unless what stands in the field already says it. */
function follow(): void {
  if (read(draft.value) !== (secondsOf(model.value) ?? null)) {
    draft.value = written(model.value);
  }
}
watch([model, format], follow);

/** Between the times the list offers, in seconds. */
const step = computed(() => Math.max(1, Math.floor(props.step)) * 60);

/** The times the list offers, each written out once. */
/** The first time in the list: the first whole minute from the lowest. */
const first = computed(() => Math.ceil(low.value / 60) * 60);

const times = computed(() => {
  const out: Array<{ time: string; label: string }> = [];
  for (let at = first.value; at <= high.value; at += step.value) {
    const time = timeOf(at);
    out.push({ time, label: written(time) });
  }
  return out;
});

const {
  id,
  open,
  active,
  activeId,
  font,
  style,
  ime,
  optionId,
  show: drop,
  hide,
  highlight,
  onFocusout,
} = useListbox({
  root,
  list,
  rows: () => times.value,
  when: () => times.value.length > 0,
  controlDisabled: () => props.disabled,
  onLeave: () => settle(),
});

/** The time in the list nearest to the one in the field, or to now. */
function nearest(): number {
  const typed = read(draft.value);
  const now = new Date();
  const target =
    typed ??
    secondsOf(model.value) ??
    (now.getHours() * 60 + now.getMinutes()) * 60 + now.getSeconds();
  // The times are a step apart from the first.
  return Math.min(
    times.value.length - 1,
    Math.max(0, Math.round((target - first.value) / step.value)),
  );
}

function show(): void {
  if (!drop()) {
    return;
  }
  navigated.value = false;
  // Opened on the time it is near, with the times around it in view.
  highlight(nearest(), "center");
}

function setSeconds(seconds: number | null): void {
  const value =
    seconds === null ? null : timeOf(Math.min(high.value, Math.max(low.value, seconds)));
  if (value !== model.value) {
    model.value = value;
  }
  draft.value = written(value);
  // The parent may have kept another time.
  void nextTick(follow);
}

function choose(time: string): void {
  setSeconds(secondsOf(time)!);
  hide();
}

/** The field is left, or Enter pressed: what stands in it becomes the time, or the time comes back. */
function settle(): void {
  const seconds = read(draft.value);
  if (seconds === undefined) {
    draft.value = written(model.value);
  } else {
    setSeconds(seconds);
  }
}

function onInput(event: Event): void {
  draft.value = (event.target as HTMLInputElement).value;
  navigated.value = false;
  if (open.value) {
    // The list follows what is typed, without taking it.
    const typed = read(draft.value);
    if (typed !== undefined && typed !== null) {
      highlight(nearest());
    }
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (ime.composing(event)) {
    return;
  }
  switch (event.key) {
    case "ArrowDown":
    case "ArrowUp": {
      event.preventDefault();
      if (!open.value) {
        show();
        return;
      }
      navigated.value = true;
      const step = event.key === "ArrowDown" ? 1 : -1;
      highlight(Math.min(times.value.length - 1, Math.max(0, active.value + step)));
      break;
    }
    case "Enter": {
      const time = open.value && navigated.value ? times.value[active.value]?.time : undefined;
      // Taking a time is not sending the form.
      if (open.value) {
        event.preventDefault();
      }
      if (time) {
        choose(time);
      } else {
        settle();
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
  <div ref="root" class="time-field" v-bind="boxAttrs" @focusout="onFocusout">
    <input
      v-bind="inputAttrs"
      class="input"
      :class="{ 'input--sm': size === 'sm', 'input--lg': size === 'lg' }"
      type="text"
      role="combobox"
      inputmode="text"
      autocomplete="off"
      aria-autocomplete="none"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="id"
      :aria-label="label"
      :aria-activedescendant="activeId"
      :value="draft"
      :placeholder="placeholder"
      :disabled="disabled"
      @click="show"
      @input="onInput"
      @keydown="onKeydown"
      @compositionstart="ime.start"
      @compositionend="ime.end"
    />
    <span class="time-field__icon ri ri-clock" aria-hidden="true" />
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
            v-for="(option, index) in times"
            :id="optionId(index)"
            :key="option.time"
            role="option"
            class="menu__item"
            :class="{ 'is-active': index === active }"
            :aria-selected="option.time === model"
            @pointermove="
              active = index;
              navigated = true;
            "
            @click="choose(option.time)"
          >
            <span class="menu__label num">{{ option.label }}</span>
            <span v-if="option.time === model" class="menu__check ri ri-check" aria-hidden="true" />
          </li>
        </ul>
      </Transition>
    </Teleport>
  </div>
</template>
