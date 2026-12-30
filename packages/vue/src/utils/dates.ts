// Dates as the calendar handles them: `YYYY-MM-DD` strings, the form an
// <input type="date"> and an API use. A day has no time and no time zone, so
// the arithmetic is done in UTC and never meets a clock change.

export type CalendarMode = "single" | "multiple" | "range";

/** A span of days, both ends included, as `YYYY-MM-DD`. */
export interface DateRange {
  start: string;
  end: string;
}

/** What a calendar holds: one `YYYY-MM-DD`, with `mode="multiple"` a list of them, with `mode="range"` a `{ start, end }`. */
export type CalendarValue<M extends CalendarMode = "single"> = M extends "range"
  ? DateRange
  : M extends "multiple"
    ? string[]
    : string;

/** A choice of `<RDatePicker>` made with one press. */
export interface DatePreset<M extends CalendarMode = "single"> {
  /** "Today", "Last 7 days". */
  label: string;
  /** What it sets, or a function that works it out at the press: today changes. */
  value: CalendarValue<M> | (() => CalendarValue<M>);
}

const dayLength = 86_400_000;

export function toUtc(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function fromUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(toUtc(value).getTime())
  );
}

/** The day it is where the user is. */
export function today(): string {
  const now = new Date();
  return fromUtc(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

export function addDays(date: string, days: number): string {
  return fromUtc(new Date(toUtc(date).getTime() + days * dayLength));
}

/** The same day some months on; the last day of the month where there is no such day. */
export function addMonths(date: string, months: number): string {
  const from = toUtc(date);
  const last = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + months + 1, 0));
  last.setUTCDate(Math.min(from.getUTCDate(), last.getUTCDate()));
  return fromUtc(last);
}

export function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

export function monthEnd(date: string): string {
  return addDays(addMonths(monthStart(date), 1), -1);
}

export function clampDate(date: string, min?: string, max?: string): string {
  if (min && date < min) {
    return min;
  }
  return max && date > max ? max : date;
}

/** Days from the start of the week to `date`. `weekStart` counts from Sunday, 0. */
export function weekOffset(date: string, weekStart: number): number {
  return (toUtc(date).getUTCDay() - weekStart + 7) % 7;
}

/** The six weeks that show a month, so every month is as tall as the next. */
export function monthWeeks(date: string, weekStart: number): string[][] {
  const first = monthStart(date);
  const from = addDays(first, -weekOffset(first, weekStart));
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (__, day) => addDays(from, week * 7 + day)),
  );
}

/** The first day of the week where the language is spoken, from Sunday, 0. Monday where the browser does not say. */
export function localeWeekStart(locale?: string): number {
  try {
    const info = new Intl.Locale(
      locale ?? new Intl.DateTimeFormat().resolvedOptions().locale,
    ) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    return ((info.getWeekInfo?.() ?? info.weekInfo)?.firstDay ?? 1) % 7;
  } catch {
    return 1;
  }
}

/** The language dates are written in: the one asked for, else the page's, else the browser's. */
export function dateLocale(locale?: string): string | undefined {
  return locale ?? (globalThis.document?.documentElement.lang || undefined);
}

// Making a formatter costs a hundred times what using it does, and a list of
// times would make one for each row at every tick.
const formats = new Map<string, Intl.DateTimeFormat>();
const agoFormats = new Map<string, Intl.RelativeTimeFormat>();

function kept<F>(cache: Map<string, F>, key: string, make: () => F): F {
  let format = cache.get(key);
  if (!format) {
    format = make();
    cache.set(key, format);
  }
  return format;
}

/** A date written out, by a formatter made once for a language and options. */
export function writeDate(
  date: Date,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
): string {
  return kept(
    formats,
    `${locale} ${JSON.stringify(options)}`,
    () => new Intl.DateTimeFormat(locale, options),
  ).format(date);
}

export interface TimeAgoOptions {
  short?: boolean;
  /** From how many days away the date is written instead. */
  days: number;
  locale?: string;
}

/** A moment as said at `now`: "5 minutes ago", "tomorrow"; the date once it is `days` away. */
export function timeAgo(date: Date, now: number, { short, days, locale }: TimeAgoOptions): string {
  const seconds = (date.getTime() - now) / 1000;
  // What is to come goes by whole minutes, rounded up: a day from now is tomorrow, not 23 hours a second later.
  const far = seconds > 45 ? Math.ceil(seconds / 60) * 60 : Math.abs(seconds);
  const style = short ? "narrow" : "long";
  const words = kept(
    agoFormats,
    `${locale} ${style}`,
    () => new Intl.RelativeTimeFormat(locale, { numeric: "auto", style }),
  );
  if (far < 45) {
    return words.format(0, "second");
  }
  // Rounded down, as an age is said, and never "0 minutes".
  const whole = (unit: number): number => Math.sign(seconds) * Math.max(1, Math.floor(far / unit));
  if (far < 3600) {
    return words.format(whole(60), "minute");
  }
  if (far < 86_400) {
    return words.format(whole(3600), "hour");
  }
  // Days go by the calendar: yesterday is the day before, however many hours ago.
  const today = new Date(now);
  const apart = Math.round(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
      dayLength,
  );
  if (Math.abs(apart) < days) {
    return words.format(apart, "day");
  }
  const sameYear = date.getFullYear() === today.getFullYear();
  return writeDate(date, locale, {
    year: sameYear ? undefined : "numeric",
    month: "short",
    day: "numeric",
  });
}
