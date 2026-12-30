<script setup lang="ts" generic="M extends CalendarMode = 'single'">
// A date in a form or a filter: a button showing the chosen day, which opens
// a calendar against it. With `mode` it takes several days or a range. Use it
// instead of an <input type="date">, whose calendar is drawn by the system.
// Renders .select-trigger, and an <RCalendar> in a .popover (components.css).
//
// Dates are `YYYY-MM-DD` strings, and are written out in the language of
// `locale` or of the page. Choosing closes the calendar, except for several
// days, which are chosen one after another.
import type { CalendarMode, CalendarValue, DatePreset, DateRange } from "../utils/dates";
import { computed, ref } from "vue";
import { useControlAttrs } from "../utils/attrs";
import { dateLocale, isDate, toUtc } from "../utils/dates";
import RCalendar from "./RCalendar.vue";
import RPopover from "./RPopover.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** What is being chosen, for a screen reader: "Due date". */
    label: string;
    /** One day (`single`, the default), several (`multiple`), or a first and a last (`range`). It decides what `v-model` holds. */
    mode?: M;
    /** Shown on the button while nothing is chosen. */
    placeholder?: string;
    /** What is chosen: a `day` (the default), or a whole `month`. A month is given as its first day; a range of months ends on the last day of its last. */
    unit?: "day" | "month";
    /** The first day that can be chosen, `YYYY-MM-DD`. */
    min?: string;
    /** The last day that can be chosen, `YYYY-MM-DD`. */
    max?: string;
    /** Days that cannot be chosen: return true for them. */
    disabledDate?: (date: string) => boolean;
    /** Language of the dates, e.g. `zh-CN`. Defaults to the page's. */
    locale?: string;
    /** First day of the week, from 0, Sunday. Defaults to what is usual where the language is spoken. */
    weekStart?: number;
    /** Choices made with one press, beside the calendar: "Today", "Last 7 days". */
    presets?: readonly DatePreset<M>[];
    /** Text of the button under the calendar that empties the choice; without it there is none. */
    clearLabel?: string;
    /** `sm` fits a narrow place: a sidebar, the heading row of a card; `lg` a form that stands alone. */
    size?: "sm" | "md" | "lg";
    /** Fills the row and reads like an input: for a form field. */
    wide?: boolean;
    /** Which edge of the button the calendar lines up with. */
    align?: "start" | "end";
    /** It cannot be opened now. */
    disabled?: boolean;
  }>(),
  {
    size: "md",
    align: "start",
  },
);

/** The chosen day as `YYYY-MM-DD`; with `mode="multiple"` a list of them, with `mode="range"` a `{ start, end }`. `null` when none is chosen. */
const model = defineModel<CalendarValue<M> | null>({ required: true });

const open = ref(false);

// `class` and `style` size the box; everything else (id, aria-*, listeners) is for the button.
const { box: boxAttrs, control: triggerAttrs } = useControlAttrs();

const text = computed(() => {
  const value = model.value as string | string[] | DateRange | null | undefined;
  const format = new Intl.DateTimeFormat(dateLocale(props.locale), {
    ...(props.unit === "month" ? { month: "short", year: "numeric" } : { dateStyle: "medium" }),
    timeZone: "UTC",
  });
  if (Array.isArray(value)) {
    const days = value.filter(isDate);
    return days.length === 0
      ? ""
      : `${format.format(toUtc(days[0]!))}${days.length > 1 ? ` +${days.length - 1}` : ""}`;
  }
  if (value && typeof value === "object") {
    return isDate(value.start) && isDate(value.end)
      ? format.formatRange(toUtc(value.start), toUtc(value.end))
      : "";
  }
  return isDate(value) ? format.format(toUtc(value)) : "";
});

function onTriggerKeydown(event: KeyboardEvent): void {
  if (event.key === "ArrowDown" && !open.value) {
    event.preventDefault();
    open.value = true;
  }
}

function onPick(): void {
  if (props.mode !== "multiple") {
    open.value = false;
  }
}

function takePreset(preset: DatePreset<M>): void {
  model.value = typeof preset.value === "function" ? preset.value() : preset.value;
  open.value = false;
}

function clear(): void {
  model.value = null;
  open.value = false;
}
</script>

<template>
  <RPopover v-model:open="open" v-bind="boxAttrs" :label="label" :align="align" :wide="wide">
    <template #trigger="{ attrs, toggle }">
      <button
        v-bind="{ ...triggerAttrs, ...attrs }"
        type="button"
        class="select-trigger"
        :class="{
          'select-trigger--field': wide,
          'select-trigger--sm': size === 'sm',
          'select-trigger--lg': size === 'lg',
        }"
        :aria-label="text ? `${label}: ${text}` : label"
        :disabled="disabled"
        @click="toggle"
        @keydown="onTriggerKeydown"
      >
        <span class="select-trigger__icon ri ri-calendar" aria-hidden="true" />
        <span class="select-trigger__value num">{{ text || placeholder }}</span>
        <span class="select-trigger__chevron ri ri-chevron-down" aria-hidden="true" />
      </button>
    </template>
    <div v-if="presets?.length" class="calendar__presets">
      <button
        v-for="preset in presets"
        :key="preset.label"
        type="button"
        class="btn btn--ghost btn--sm"
        @click="takePreset(preset)"
      >
        {{ preset.label }}
      </button>
    </div>
    <RCalendar
      v-model="model"
      :label="label"
      :mode="mode"
      :unit="unit"
      :min="min"
      :max="max"
      :disabled-date="disabledDate"
      :locale="locale"
      :week-start="weekStart"
      @pick="onPick"
    />
    <div v-if="clearLabel && text" class="calendar__footer">
      <button type="button" class="btn btn--ghost btn--sm" @click="clear">
        {{ clearLabel }}
      </button>
    </div>
  </RPopover>
</template>
