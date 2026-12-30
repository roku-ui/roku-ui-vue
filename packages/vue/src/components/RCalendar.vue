<script setup lang="ts" generic="M extends CalendarMode = 'single'">
// A month of days to choose from, standing in the page: one day, several, or
// a range. For a date in a form or a filter use <RDatePicker>, a button that
// opens this. Renders .calendar (components.css).
//
// Dates are `YYYY-MM-DD` strings: a day, with no time and no time zone. The
// names of months and weekdays come from the browser, in the language of
// `locale` or of the page (`<html lang>`), so the calendar takes no text.
//
// Keyboard follows the ARIA date grid: the arrow keys move by a day and a
// week, Home / End to the ends of the week, Page Up / Page Down by a month and
// with Shift by a year, Enter / Space choose. The heading opens the months. With
// `unit="month"` there are only the months, and they are what is chosen.
import type { CalendarMode, CalendarValue, DateRange } from "../utils/dates";
import { computed, nextTick, ref, watch } from "vue";
import {
  addDays,
  addMonths,
  clampDate,
  dateLocale,
  isDate,
  localeWeekStart,
  monthEnd,
  monthStart,
  monthWeeks,
  today,
  toUtc,
  weekOffset,
} from "../utils/dates";

const props = defineProps<{
  /** What is being chosen, for a screen reader: "Due date". */
  label: string;
  /** One day (`single`, the default), several (`multiple`), or a first and a last (`range`). It decides what `v-model` holds. */
  mode?: M;
  /** What is chosen: a `day` (the default), or a whole `month`. A month is given as its first day; a range of months ends on the last day of its last. */
  unit?: "day" | "month";
  /** The first day that can be chosen, `YYYY-MM-DD`. */
  min?: string;
  /** The last day that can be chosen, `YYYY-MM-DD`. */
  max?: string;
  /** Days that cannot be chosen: return true for them. */
  disabledDate?: (date: string) => boolean;
  /** Language of the month and weekday names, e.g. `zh-CN`. Defaults to the page's. */
  locale?: string;
  /** First day of the week, from 0, Sunday. Defaults to what is usual where the language is spoken. */
  weekStart?: number;
}>();

const emit = defineEmits<{
  /** A choice was completed: a day, or both ends of a range. A picker closes on it. */
  pick: [];
}>();

/** The chosen day as `YYYY-MM-DD`; with `mode="multiple"` a list of them, with `mode="range"` a `{ start, end }`. `null` when none is chosen. */
const model = defineModel<CalendarValue<M> | null>({ required: true });

const now = today();
const root = ref<HTMLElement>();
const monthly = computed(() => props.unit === "month");
const wantsMonths = ref(false);
const view = computed(() => (monthly.value || wantsMonths.value ? "months" : "days"));
/** The first end of a range, until the second is chosen. */
const pending = ref<string>();
/** The day under the pointer or the keyboard, the other end of a range while it is being chosen. */
const pointed = ref<string>();

/** The date that stands for what a date is in: itself, or the first of its month. */
function unitOf(date: string): string {
  return monthly.value ? monthStart(date) : date;
}

const chosen = computed<string[]>(() => {
  const value = model.value as string | string[] | DateRange | null | undefined;
  if (!value) {
    return [];
  }
  if (typeof value === "string") {
    return [value].filter(isDate).map(unitOf);
  }
  return (Array.isArray(value) ? value : [value.start, value.end]).filter(isDate).map(unitOf);
});

/** The day the keyboard is on; the month that shows is its month. */
const cursor = ref(clampDate(chosen.value[0] ?? now, props.min, props.max));

// A value set from outside is brought into view.
watch(chosen, (dates) => {
  if (dates.length > 0 && !dates.includes(unitOf(cursor.value))) {
    cursor.value = clampDate(dates[0]!, props.min, props.max);
  }
});

const lang = computed(() => dateLocale(props.locale));
const firstDay = computed(() => props.weekStart ?? localeWeekStart(lang.value));
const weeks = computed(() => monthWeeks(cursor.value, firstDay.value));

function formatter(options: Intl.DateTimeFormatOptions): (date: string) => string {
  const format = new Intl.DateTimeFormat(lang.value, { ...options, timeZone: "UTC" });
  return (date) => format.format(toUtc(date));
}

const monthTitle = computed(() => formatter({ month: "long", year: "numeric" }));
const yearTitle = computed(() => formatter({ year: "numeric" }));
const monthName = computed(() => formatter({ month: "short" }));
const dayTitle = computed(() => formatter({ dateStyle: "full" }));
const weekdayShort = computed(() => formatter({ weekday: "short" }));
const weekdayLong = computed(() => formatter({ weekday: "long" }));

const months = computed(() =>
  Array.from(
    { length: 12 },
    (_, month) => `${cursor.value.slice(0, 4)}-${String(month + 1).padStart(2, "0")}-01`,
  ),
);

/** What the arrows beside the heading lead to: a month, or a year while the months show. */
const span = computed(() => (view.value === "days" ? 1 : 12));
const heading = computed(() => (view.value === "days" ? monthTitle.value : yearTitle.value));
const previous = computed(() => addMonths(monthStart(cursor.value), -span.value));
const next = computed(() => addMonths(monthStart(cursor.value), span.value));
const spanStart = computed(() =>
  view.value === "days" ? monthStart(cursor.value) : months.value[0]!,
);
const spanEnd = computed(() => monthEnd(view.value === "days" ? cursor.value : months.value[11]!));

/** The two ends to draw: the range chosen, or the one being chosen. */
const ends = computed<DateRange | undefined>(() => {
  if (props.mode !== "range") {
    return undefined;
  }
  if (pending.value) {
    const other = unitOf(pointed.value ?? pending.value);
    return other < pending.value
      ? { start: other, end: pending.value }
      : { start: pending.value, end: other };
  }
  return chosen.value.length === 2 ? { start: chosen.value[0]!, end: chosen.value[1]! } : undefined;
});

/** No day from the first to the last can be chosen. */
function outside(first: string, last = first): boolean {
  return (!!props.min && last < props.min) || (!!props.max && first > props.max);
}

function isDisabled(date: string): boolean {
  return outside(date, monthly.value ? monthEnd(date) : date) || !!props.disabledDate?.(date);
}

function isChosen(date: string): boolean {
  return props.mode === "range"
    ? date === ends.value?.start || date === ends.value?.end
    : chosen.value.includes(date);
}

function focusCursor(): void {
  void nextTick(() =>
    root.value?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true }),
  );
}

function move(date: string): void {
  cursor.value = clampDate(date, props.min, props.max);
  pointed.value = cursor.value;
  focusCursor();
}

function set(value: string | string[] | DateRange): void {
  model.value = value as CalendarValue<M>;
}

function choose(date: string): void {
  if (isDisabled(date)) {
    return;
  }
  cursor.value = date;
  if (props.mode === "multiple") {
    set(
      chosen.value.includes(date)
        ? chosen.value.filter((day) => day !== date)
        : [...chosen.value, date].sort(),
    );
    emit("pick");
    return;
  }
  if (props.mode === "range") {
    if (!pending.value) {
      pending.value = date;
      pointed.value = date;
      return;
    }
    const [start, end] = [pending.value, date].sort() as [string, string];
    pending.value = undefined;
    set({ start, end: monthly.value ? monthEnd(end) : end });
    emit("pick");
    return;
  }
  set(date);
  emit("pick");
}

function chooseMonth(month: string): void {
  if (monthly.value) {
    choose(month);
    return;
  }
  const months = Number(month.slice(5, 7)) - Number(cursor.value.slice(5, 7));
  cursor.value = clampDate(addMonths(cursor.value, months), props.min, props.max);
  wantsMonths.value = false;
  focusCursor();
}

/** Where a key leads from the day the keyboard is on. */
function dayAt(event: KeyboardEvent): string | undefined {
  const from = cursor.value;
  switch (event.key) {
    case "ArrowLeft": {
      return addDays(from, -1);
    }
    case "ArrowRight": {
      return addDays(from, 1);
    }
    case "ArrowUp": {
      return addDays(from, -7);
    }
    case "ArrowDown": {
      return addDays(from, 7);
    }
    case "Home": {
      return addDays(from, -weekOffset(from, firstDay.value));
    }
    case "End": {
      return addDays(from, 6 - weekOffset(from, firstDay.value));
    }
    case "PageUp": {
      return addMonths(from, event.shiftKey ? -12 : -1);
    }
    case "PageDown": {
      return addMonths(from, event.shiftKey ? 12 : 1);
    }
  }
}

const monthSteps: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -3,
  ArrowDown: 3,
  PageUp: -12,
  PageDown: 12,
};

function onKeydown(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  const to =
    view.value === "days"
      ? dayAt(event)
      : monthSteps[event.key] && addMonths(cursor.value, monthSteps[event.key]!);
  if (to) {
    event.preventDefault();
    move(to);
  }
}

defineExpose({
  /** Focus the day the keyboard is on. */
  focus: focusCursor,
});
</script>

<template>
  <div ref="root" class="calendar" role="group" :aria-label="label">
    <div class="calendar__header">
      <button
        type="button"
        class="icon-btn icon-btn--sm"
        :aria-label="heading(previous)"
        :disabled="!!min && min >= spanStart"
        @click="cursor = clampDate(addMonths(cursor, -span), min, max)"
      >
        <span class="ri ri-chevron-left" aria-hidden="true" />
      </button>
      <span v-if="monthly" class="calendar__title" aria-live="polite">{{ heading(cursor) }}</span>
      <button
        v-else
        type="button"
        class="calendar__title"
        aria-live="polite"
        :aria-expanded="view === 'months'"
        @click="wantsMonths = !wantsMonths"
      >
        {{ heading(cursor) }}
      </button>
      <button
        type="button"
        class="icon-btn icon-btn--sm"
        :aria-label="heading(next)"
        :disabled="!!max && max <= spanEnd"
        @click="cursor = clampDate(addMonths(cursor, span), min, max)"
      >
        <span class="ri ri-chevron-right" aria-hidden="true" />
      </button>
    </div>
    <table
      v-if="view === 'days'"
      class="calendar__grid"
      role="grid"
      :aria-label="monthTitle(cursor)"
      :aria-multiselectable="mode === 'multiple' || mode === 'range' || undefined"
      @keydown="onKeydown"
      @mouseleave="pointed = undefined"
    >
      <thead>
        <tr>
          <th
            v-for="day in weeks[0]"
            :key="day"
            class="calendar__weekday"
            scope="col"
            :aria-label="weekdayLong(day)"
          >
            {{ weekdayShort(day) }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="week in weeks" :key="week[0]">
          <td
            v-for="day in week"
            :key="day"
            class="calendar__cell"
            :class="{
              'is-between': !!ends && day >= ends.start && day <= ends.end,
              'is-start': day === ends?.start,
              'is-end': day === ends?.end,
            }"
            :aria-selected="isChosen(day)"
          >
            <button
              type="button"
              class="calendar__day"
              :class="{
                'is-outside': day.slice(0, 7) !== cursor.slice(0, 7),
                'is-selected': isChosen(day),
              }"
              :tabindex="day === cursor ? 0 : -1"
              :data-autofocus="day === cursor ? '' : undefined"
              :aria-label="dayTitle(day)"
              :aria-current="day === now ? 'date' : undefined"
              :aria-disabled="isDisabled(day) || undefined"
              @click="choose(day)"
              @mouseenter="pointed = day"
            >
              {{ Number(day.slice(8)) }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>
    <div
      v-else
      class="calendar__months"
      role="group"
      :aria-label="yearTitle(cursor)"
      @keydown="onKeydown"
      @mouseleave="pointed = undefined"
    >
      <button
        v-for="month in months"
        :key="month"
        type="button"
        class="calendar__month"
        :class="{
          'is-selected': monthly ? isChosen(month) : month.slice(0, 7) === cursor.slice(0, 7),
          'is-between': monthly && !!ends && month > ends.start && month < ends.end,
        }"
        :aria-pressed="monthly ? isChosen(month) : undefined"
        :tabindex="month.slice(0, 7) === cursor.slice(0, 7) ? 0 : -1"
        :data-autofocus="month.slice(0, 7) === cursor.slice(0, 7) ? '' : undefined"
        :aria-label="monthTitle(month)"
        :aria-current="month.slice(0, 7) === now.slice(0, 7) ? 'date' : undefined"
        :aria-disabled="(monthly && isDisabled(month)) || undefined"
        :disabled="outside(month, monthEnd(month))"
        @mouseenter="pointed = month"
        @click="chooseMonth(month)"
      >
        {{ monthName(month) }}
      </button>
    </div>
  </div>
</template>
