# RAvatar

The picture of a person or a thing, with its first letter while there is no picture or
when it fails to load. For letters or an icon alone, a bare `.avatar` is enough.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RAvatar } from "@roku-ui/vue";

const picture =
  "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 fill=%22%23708090%22/%3E%3Ccircle cx=%2216%22 cy=%2212%22 r=%226%22 fill=%22%23fff%22/%3E%3Ccircle cx=%2216%22 cy=%2230%22 r=%2211%22 fill=%22%23fff%22/%3E%3C/svg%3E";
</script>

<template>
  <RAvatar label="Ana" :src="picture" round />
  <!-- No picture, or one that fails to load -->
  <RAvatar label="Ben" src="/missing.png" round />
  <RAvatar label="Workspace" size="lg">
    <span class="i-jannchie-folder" aria-hidden="true" />
  </RAvatar>
</template>
```
<!-- demo:end -->

## Notes

- `label` is what a screen reader says. With the name written beside it, add
  `aria-hidden="true"`, or it is said twice.
- Several people of one thing go in an `.avatar-group`.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The name of the person or the thing: what a screen reader says, and where the letter comes from. With the name written beside it, add `aria-hidden="true"`. |
| `src` | `string \| null` |  | Address of the picture. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` in a row or beside small text, `lg` at the head of a page. |
| `round` | `boolean` |  | A circle: for a person, where the app tells people from things by shape. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `default` |  | What shows without a picture, in place of the letter: an icon. |
<!-- api:end -->
