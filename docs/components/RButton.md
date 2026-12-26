# RButton

The button: text, an icon and text, or an icon alone. One component for all three, so
they share their variants, sizes and states.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RButton } from '@roku-ui/vue'
import { ref } from 'vue'

const shuffle = ref(false)
const saving = ref(false)

function save(): void {
  saving.value = true
  setTimeout(() => (saving.value = false), 1500)
}
</script>

<template>
  <!-- With text: the main action, a quiet one, one beside others, one that destroys -->
  <RButton variant="primary" :loading="saving" @click="save">
    Save
  </RButton>
  <RButton icon="i-jannchie-upload">
    Import
  </RButton>
  <RButton variant="ghost">
    Cancel
  </RButton>
  <RButton variant="danger" size="sm">
    Delete
  </RButton>

  <!-- An icon alone: `label` names it -->
  <RButton icon="i-jannchie-refresh" label="Refresh" />
  <RButton icon="i-jannchie-edit" label="Rename" variant="secondary" />
  <RButton
    icon="i-jannchie-shuffle"
    label="Shuffle"
    :pressed="shuffle"
    @click="shuffle = !shuffle"
  />
  <RButton icon="i-jannchie-fill-play" label="Play" variant="primary" size="lg" round />

  <!-- Copies, and shows a tick for a moment -->
  <RButton copy="pnpm add @roku-ui/vue" label="Copy" copied-label="Copied" size="sm" />
  <RButton copy="https://roku-ui.jannchie.workers.dev" variant="ghost" size="sm">
    Copy link
  </RButton>
</template>
```
<!-- demo:end -->

## Notes

- Without text it is a square holding the `icon`, and `label` is required: it names the
  button for a screen reader and shows as its tooltip (the library's own, the
  [`vTooltip`](../composables.md#vtooltip) directive; do not add a `title`).
- `variant="primary"` is the main action of a view, one per view. Left out, a button with
  text is `secondary` (a quiet fill) and an icon alone is `ghost`: a row of icon buttons
  is all ghost.
- `icon` is a class name from the app's icon set (with the UnoCSS preset:
  `i-jannchie-<name>`, or `i-jannchie-fill-<name>` for solid shapes).
- `copy` makes the press copy a text; the icon turns to a tick for a moment, and
  `copiedLabel` is said in place of `label` meanwhile. Without an `icon` of its own it
  shows the copy icon. For a row or a menu item that copies, use
  [`useCopy`](../composables.md#usecopy).
- `loading` puts a spinner in place of the icon and stops the press; say what is under
  way in the text if it takes long ("Saving").
- Pass `pressed` only for a toggle; it sets `aria-pressed`.
- A link that looks like a button is not this component: write `<a class="btn">` or
  `<RouterLink class="btn">` (see [classes](../reference/classes.md#btn)).

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `variant` | `"secondary" \| "primary" \| "ghost" \| "danger"` | `undefined` | `primary` is the main action of a view, one per view. `secondary` is a quiet filled button, `ghost` has no fill until hovered, `danger` destroys something. Left out: `secondary` with text, `ghost` for an icon alone. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` inside a row or beside small text, `lg` for a main control. |
| `icon` | `IconSource` | `undefined` | An icon: a class, e.g. `i-jannchie-play`, or a component. Before the text; without text it is the whole button. |
| `label` | `string` | `undefined` | What the button does, in the user's language: its accessible name and tooltip. Required when there is no text. |
| `copy` | `string \| (() => string)` | `undefined` | The press copies this text, and the icon turns to a tick for a moment. A function is called at the press, for text that is costly to build. |
| `copiedLabel` | `string` | `undefined` | Said in place of `label` for a moment after copying: "Copied". |
| `loading` | `boolean` |  | Work started by the press is under way: a spinner takes the place of the icon and it cannot be pressed. |
| `pressed` | `boolean` | `undefined` | Makes it a toggle: pass its on/off state. Leave out for a plain button. |
| `round` | `boolean` |  | A circle instead of a rounded square, for an icon alone. |
| `wide` | `boolean` |  | Fills the row, for a button with text. |
| `disabled` | `boolean` |  | It cannot be pressed now. |
| `type` | `"button" \| "submit" \| "reset"` | `"button"` | `submit` sends the form it is in. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `copied` | `[ok: boolean]` | After a press that copies: whether the text reached the clipboard. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `default` |  | The text. Left out, the button is the icon alone and needs a `label`. |
<!-- api:end -->
