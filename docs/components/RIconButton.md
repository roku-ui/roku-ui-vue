# RIconButton

A square button holding one icon. It has no visible text, so `label` is required: it
names the button for a screen reader and shows as its tooltip.

A button with text is not a component: write `<button class="btn">` (see
[classes](../reference/classes.md#btn)).

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RIconButton } from '@roku-ui/vue'
import { ref } from 'vue'

const shuffle = ref(false)
const liked = ref(true)
</script>

<template>
  <RIconButton icon="i-jannchie-refresh" label="Refresh" />
  <RIconButton icon="i-jannchie-dots" label="More" size="sm" />
  <RIconButton icon="i-jannchie-edit" label="Rename" tone="filled" />

  <!-- A toggle: pass its state as `pressed` -->
  <RIconButton
    icon="i-jannchie-shuffle"
    label="Shuffle"
    :pressed="shuffle"
    @click="shuffle = !shuffle"
  />
  <RIconButton
    :icon="liked ? 'i-jannchie-fill-heart' : 'i-jannchie-heart'"
    label="Like"
    :pressed="liked"
    @click="liked = !liked"
  />

  <!-- The one light key of a view -->
  <RIconButton icon="i-jannchie-fill-play" label="Play" tone="primary" size="lg" round />
</template>
```
<!-- demo:end -->

## Notes

- `icon` is a class name from the app's icon set (with the UnoCSS preset:
  `i-jannchie-<name>`, or `i-jannchie-fill-<name>` for solid shapes).
- `tone="primary"` is the one light key of a view. A row of icon buttons is all `ghost`.
- Pass `pressed` only for a toggle; it sets `aria-pressed`.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `icon` (required) | `string` |  | Icon class, e.g. `i-jannchie-play`. |
| `label` (required) | `string` |  | What the button does, in the user's language: the accessible name and the tooltip. |
| `tone` | `"ghost" \| "filled" \| "primary"` | `"ghost"` | `ghost` has no fill until hovered, `filled` is a quiet filled key, `primary` the one light key of a view. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` inside a row or beside small text, `lg` for a main control. |
| `round` | `boolean` |  | A circle instead of a rounded square. |
| `pressed` | `boolean` | `undefined` | Makes it a toggle: pass its on/off state. Leave out for a plain button. |
| `disabled` | `boolean` |  | It cannot be pressed now. |
<!-- api:end -->
