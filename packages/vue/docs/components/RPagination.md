# RPagination

The pages of a long list, one shown at a time: search results, a log, an archive. It
shows the first and the last page, the current one and its neighbours, and an ellipsis
for each run left out.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RPagination } from "@roku-ui/vue";
import { ref } from "vue";

const page = ref(5);
const short = ref(1);
</script>

<template>
  <RPagination
    v-model="page"
    :count="20"
    label="Pages of results"
    previous-label="Previous page"
    next-label="Next page"
  />
  <!-- Under a table in a card -->
  <RPagination v-model="short" :count="4" label="Pages of runs" size="sm" />
</template>
```
<!-- demo:end -->

## Notes

- `v-model` is the page shown, from 1; `count` is how many there are. Fetching the page
  and drawing its rows is the app's.
- It keeps its width as the current page moves: the same number of places, `siblings`
  on each side of the current page, plus the first, the last and two gaps.
- The arrows show when both `previous-label` and `next-label` are named.
- Where each page has an address, pass `href`: the pages become links, which the browser
  or the router follows, and the page can be bookmarked.
- A list that can simply go on as it is scrolled needs no pages. Put the pagination
  under the list, in the `.page-body`, not in the toolbar.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `count` (required) | `number` |  | How many pages there are. |
| `label` (required) | `string` |  | What is paged, for a screen reader: "Pages of results". |
| `previousLabel` | `string` |  | Names the button to the page before. The two arrows show when both are named. |
| `nextLabel` | `string` |  | Names the button to the page after. |
| `siblings` | `number` | `1` | How many pages are shown on each side of the current one. |
| `href` | `((page: number) => string)` |  | The address of a page: each page is then a link, which the router or the browser follows. |
| `size` | `"sm" \| "md"` | `"md"` | `sm` fits under a table in a card, or a narrow pane. |
| `disabled` | `boolean` |  | No page can be chosen now: while the next one loads. |
| `v-model` (required) | `number` |  | The page shown, from 1. |
<!-- api:end -->
