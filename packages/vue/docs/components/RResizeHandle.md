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
import { RResizeHandle } from "@roku-ui/vue";
import { ref } from "vue";

const width = ref(180);
const reading = ref(240);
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

  <!-- A centred column: an edge on each side, and a default that pulls the drag in -->
  <div class="flex h-36 w-full justify-center overflow-hidden rounded-lg bg-bg">
    <RResizeHandle
      v-model="reading"
      label="Reading width"
      side="end"
      :min="160"
      :max="400"
      :scale="2"
      :default-width="240"
      :snap="16"
      mirror
    />
    <div class="shrink-0 bg-surface-2 p-3 text-text-2" :style="{ width: `${reading}px` }">
      <span class="num">{{ reading }}px</span>
    </div>
    <RResizeHandle
      v-model="reading"
      label="Reading width"
      :min="160"
      :max="400"
      :scale="2"
      :default-width="240"
      :snap="16"
    />
  </div>
</template>
```
<!-- demo:end -->

## Notes

- The model is the width in pixels. The component does not apply it: the app does, here
  as the `--sidebar-w` of the shell.
- A double click, or Enter on the focused handle, returns to `default-width`. Left out, it
  is the width the model starts with, so pass it when the app restores a kept width itself.
- `null` is the width the styles give the column: with `:default-width="null"` a double
  click takes the dragged width away. While the model is `null` the column is measured: the
  element beside the handle, or the one `column` returns when the handle is inside it.
- `snap` makes a drag land on the default width when it comes that close. The keys do not
  snap.
- For a column centred on the page, put a handle at each edge with `:scale="2"`, and make
  one of them a `mirror`: the width stays one control for the keyboard and a screen reader.
- The model moves with every step of a drag; `change` comes once, when the edge is let go.
  Write the width down there.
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
| `max` (required) | `number \| (() => number)` |  | The widest the column gets, in pixels. A function is asked each time it matters, for a limit that depends on the window. |
| `side` | `"start" \| "end"` | `"start"` | Which side of the handle the resized column is on: `start` for a sidebar before it, `end` for a pane after it. |
| `defaultWidth` | `number \| null` | `undefined` | The width a double click or Enter returns to: `null` gives the column back the width the styles give it. Left out, it is the width the model starts with. |
| `snap` | `number` |  | How close to the default width, in pixels, a drag has to come to land on it. |
| `scale` | `number` | `1` | How much wider the column gets for each pixel the edge moves: 2 for a column centred on the page, which grows on both sides at once. |
| `mirror` | `boolean` |  | A second handle for a column that already has one, at its other edge: for the pointer only, with no tab stop and nothing said to a screen reader. |
| `column` | `(() => HTMLElement \| null \| undefined)` |  | The column itself, measured while the model is `null`. Left out, it is the element beside the handle, on its `side`. |
| `storageKey` | `string` |  | localStorage key the width is remembered under. Without it the width lasts until the page is reloaded. |
| `v-model` (required) | `number \| null` |  | The width of the column, in pixels. `null` means it has the width the styles give it. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `change` | `[width: number \| null]` | The edge was let go, or moved by a key: the width to keep. While it is dragged only the model moves. |
<!-- api:end -->
