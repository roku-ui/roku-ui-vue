# RResizeHandle

A bar on the boundary between two columns, dragged to resize one of them: the sidebar
of a `.shell`, a detail pane. It takes no room of its own. In a shell it adds no line: the
edge of the panel brightens on hover and while dragging.

## Example

A sidebar the user can widen, remembered across visits:

```vue
<script setup lang="ts">
import { RResizeHandle, RSidebar } from '@roku-ui/vue'
import { ref } from 'vue'

const sidebar = ref(232)
</script>

<template>
  <div class="shell" :style="{ '--sidebar-w': `${sidebar}px` }">
    <RSidebar label="Navigation" close-label="Close">…</RSidebar>
    <RResizeHandle
      v-model="sidebar"
      label="Sidebar width"
      :min="180"
      :max="400"
      storage-key="app:sidebar"
    />
    <main class="shell__panel">…</main>
  </div>
</template>
```

Between any two columns:

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RResizeHandle } from '@roku-ui/vue'
import { ref } from 'vue'

const width = ref(180)
</script>

<template>
  <div class="flex h-36 w-full overflow-hidden rounded-lg bg-bg">
    <div class="shrink-0 p-3 text-text-2" :style="{ width: `${width}px` }">
      <span class="num">{{ width }}px</span>
    </div>
    <RResizeHandle v-model="width" label="Pane width" :min="120" :max="320" />
    <div class="min-w-0 flex-1 bg-surface-2 p-3 text-text-2">
      Drag the edge, or focus it and use the arrow keys
    </div>
  </div>
</template>
```
<!-- demo:end -->

## Notes

- The model is the width in pixels. The component does not apply it: the app does, here
  as the `--sidebar-w` of the shell.
- The value the model starts with is the default width: a double click, or Enter on the
  focused handle, returns to it.
- With `storage-key` the width is kept in `localStorage` and restored before the first
  render, so the column does not jump.
- For a pane on the far side (a detail pane on the right), put the handle before the
  pane and pass `side="end"`: dragging left then widens it.
- In a `.shell` the handle goes away below 768px, with the sidebar.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What it resizes, for a screen reader: "Sidebar width". |
| `min` (required) | `number` |  | The narrowest the column gets, in pixels. |
| `max` (required) | `number` |  | The widest the column gets, in pixels. |
| `side` | `"start" \| "end"` | `"start"` | Which side of the handle the resized column is on: `start` for a sidebar before it, `end` for a pane after it. |
| `storageKey` | `string` |  | localStorage key the width is remembered under. Without it the width lasts until the page is reloaded. |
| `v-model` (required) | `number` |  | The width of the column, in pixels. |
<!-- api:end -->
