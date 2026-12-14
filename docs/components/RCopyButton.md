# RCopyButton

A button that copies a text and shows a tick for a moment: on a block of code, under a
message.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RCopyButton } from '@roku-ui/vue'

const command = 'pnpm add @roku-ui/vue'
</script>

<template>
  <div class="code w-full">
    <RCopyButton class="code__copy" :text="command" label="Copy" copied-label="Copied" />
    <pre><code>{{ command }}</code></pre>
  </div>
</template>
```
<!-- demo:end -->

## Notes

- Add `class="code__copy"` to put it in the corner of a `.code` block.
- For a row or a menu item that copies, use [`useCopy`](../composables.md#usecopy).

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `text` (required) | `string \| (() => string)` |  | What is copied. A function is called at the press, for text that is costly to build. |
| `label` (required) | `string` |  | What the button does, in the user's language: the accessible name and the tooltip. |
| `copiedLabel` | `string` | `undefined` | Said in its place for a moment after copying: "Copied". |
| `size` | `"sm" \| "md"` | `"sm"` | `sm` inside a row or under a message. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `copy` | `[ok: boolean]` | After the press: whether the text reached the clipboard. |
<!-- api:end -->
