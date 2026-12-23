# RHoverCard

More about a name or a link, in a card that shows when the pointer rests on it or the
keyboard reaches it: who a user is, what a model costs. For a few words use
[`v-tooltip`](../composables.md#vtooltip); for something to press or fill in,
[`RPopover`](RPopover.md).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RAvatar, RHoverCard } from '@roku-ui/vue'
</script>

<template>
  <p>
    Added by
    <RHoverCard>
      <a class="text-link" href="#ana">Ana</a>
      <template #card>
        <div class="flex gap-3 w-56">
          <RAvatar label="Ana" round aria-hidden="true" />
          <div>
            <p class="font-medium">
              Ana Lima
            </p>
            <p class="text-3 text-xs">
              42 playlists, since 2024
            </p>
          </div>
        </div>
      </template>
    </RHoverCard>
  </p>
</template>
```
<!-- demo:end -->

## Notes

- A finger has no hover: on a phone the card never shows. It holds nothing that is not
  also behind the link.
- The pointer can go into the card, to select a text in it. The keyboard cannot: put no
  control there.
- The card is drawn only while it shows, so a component in it can fetch what it needs
  when it is mounted. It is placed again when that makes it taller.
- Esc closes it, and so does a press on the link.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `align` | `"start" \| "end"` | `"start"` | Which edge of the link the card lines up with. |
| `delay` | `number` | `400` | Milliseconds the pointer rests on the link before the card shows. |
| `v-model:open` | `boolean` | `false` | Whether the card is showing. Optional: without it the card keeps its own state. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `default` |  | What the card is about: a link, a name. |
| `card` |  | What the card holds. It is drawn only while it shows, so it can load what it needs then. |
<!-- api:end -->
