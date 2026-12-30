<script setup lang="ts">
// How long ago something happened, or how soon it will: "5 minutes ago",
// "yesterday". It moves on by itself while the page is open, and the full date
// and time is its tooltip. After a week it is the date. Where the exact time is
// the point (a log, an invoice), write it out in a <time>. Renders a <time>.
//
// The words come from the browser, in the language of `locale` or of the page.
// A page drawn on a server says it a moment earlier, in the server's time zone:
// `data-allow-mismatch` tells Vue so.
import { computed, onBeforeUnmount, onMounted } from "vue";
import { vTooltip } from "../composables/tooltip";
import { clock, watchClock } from "../utils/clock";
import { dateLocale, timeAgo, writeDate } from "../utils/dates";

const props = withDefaults(
  defineProps<{
    /** The moment: a `Date`, milliseconds since 1970, or a string `new Date()` reads (ISO 8601). */
    value: Date | string | number;
    /** As few letters as the language allows, for a narrow column: "5m ago". */
    short?: boolean;
    /** How many days away it is still said in words; further off it is the date. */
    days?: number;
    /** Language of the words, e.g. `zh-CN`. Defaults to the page's. */
    locale?: string;
  }>(),
  {
    days: 7,
  },
);

const date = computed(() => new Date(props.value));
const valid = computed(() => !Number.isNaN(date.value.getTime()));
const text = computed(() =>
  valid.value
    ? timeAgo(date.value, clock.value, {
        short: props.short,
        days: props.days,
        locale: dateLocale(props.locale),
      })
    : "",
);
const full = computed(() =>
  valid.value
    ? writeDate(date.value, dateLocale(props.locale), { dateStyle: "full", timeStyle: "short" })
    : undefined,
);

let stop: (() => void) | undefined;
onMounted(() => {
  stop = watchClock();
});
onBeforeUnmount(() => stop?.());
</script>

<template>
  <time
    v-tooltip="full"
    class="num"
    :datetime="valid ? date.toISOString() : undefined"
    data-allow-mismatch="text"
    >{{ text }}</time
  >
</template>
