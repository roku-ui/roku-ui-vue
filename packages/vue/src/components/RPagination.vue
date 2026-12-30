<script setup lang="ts">
// The pages of a long list, one shown at a time: search results, a log, an
// archive. Where the list can simply go on as it is scrolled, let it: pages
// are for a list that is read page by page, or whose page is in the address.
// Renders .pagination (components.css).
//
// It shows the first and the last page, the current one and its neighbours,
// and an ellipsis for each run left out, so it keeps its width while the
// current page moves. Each page is a button, or with `href` a link.
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /** How many pages there are. */
    count: number;
    /** What is paged, for a screen reader: "Pages of results". */
    label: string;
    /** Names the button to the page before. The two arrows show when both are named. */
    previousLabel?: string;
    /** Names the button to the page after. */
    nextLabel?: string;
    /** How many pages are shown on each side of the current one. */
    siblings?: number;
    /** The address of a page: each page is then a link, which the router or the browser follows. */
    href?: (page: number) => string;
    /** `sm` fits under a table in a card, or a narrow pane. */
    size?: "sm" | "md";
    /** No page can be chosen now: while the next one loads. */
    disabled?: boolean;
  }>(),
  {
    siblings: 1,
    size: "md",
  },
);

/** The page shown, from 1. */
const model = defineModel<number>({ required: true });

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/** The pages to show, in order, with `null` for each run left out. */
const items = computed<Array<number | null>>(() => {
  const count = Math.max(0, Math.floor(props.count));
  const around = Math.max(0, Math.floor(props.siblings));
  // First, last, the current one with its neighbours, and a gap on each side.
  const slots = 2 * around + 5;
  if (count <= slots) {
    return range(1, count);
  }
  const current = Math.min(count, Math.max(1, model.value));
  // A gap stands only for two pages or more: for one, that page is shown.
  if (current <= around + 3) {
    return [...range(1, slots - 2), null, count];
  }
  if (current >= count - around - 2) {
    return [1, null, ...range(count - slots + 3, count)];
  }
  return [1, null, ...range(current - around, current + around), null, count];
});

/** What leads to a page: a link where pages have addresses, else a button, which cannot be pressed past the ends. */
function target(page: number): { is: "a" | "button"; attrs: Record<string, unknown> } {
  const reachable = page >= 1 && page <= props.count && !props.disabled;
  return props.href && reachable
    ? { is: "a", attrs: { href: props.href(page) } }
    : { is: "button", attrs: { type: "button", disabled: !reachable } };
}

function go(page: number, event: MouseEvent): void {
  // A link opened in a new tab or window leaves this list where it is.
  if (props.href && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) {
    return;
  }
  if (!props.disabled && page >= 1 && page <= props.count && page !== model.value) {
    model.value = page;
  }
}
</script>

<template>
  <nav class="pagination" :class="{ 'pagination--sm': size === 'sm' }" :aria-label="label">
    <component
      :is="target(model - 1).is"
      v-bind="target(model - 1).attrs"
      v-if="previousLabel && nextLabel"
      class="pagination__item pagination__step"
      :aria-label="previousLabel"
      @click="go(model - 1, $event)"
    >
      <span class="ri ri-chevron-left" aria-hidden="true" />
    </component>
    <template v-for="(page, at) in items" :key="page ?? `gap-${at}`">
      <span v-if="page === null" class="pagination__gap" aria-hidden="true">…</span>
      <component
        :is="target(page).is"
        v-bind="target(page).attrs"
        v-else
        class="pagination__item"
        :aria-current="page === model ? 'page' : undefined"
        @click="go(page, $event)"
      >
        {{ page }}
      </component>
    </template>
    <component
      :is="target(model + 1).is"
      v-bind="target(model + 1).attrs"
      v-if="previousLabel && nextLabel"
      class="pagination__item pagination__step"
      :aria-label="nextLabel"
      @click="go(model + 1, $event)"
    >
      <span class="ri ri-chevron-right" aria-hidden="true" />
    </component>
  </nav>
</template>
