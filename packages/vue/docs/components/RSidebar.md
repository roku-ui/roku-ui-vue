# RSidebar

The sidebar of a `.shell`. At 768px and above it is the column beside the panel, as a
plain `<aside class="shell__side">` is. Below 768px it is hidden, and a button in the
page opens it as a drawer from the left. The content is written once, in its slot.

Two rows can stay while the rest scrolls: `header`, for the name of the app, and `footer`,
for the account or the settings.

```vue
<RSidebar label="Navigation" close-label="Close">
  <template #header>
    <RouterLink to="/" class="font-medium">Audoria</RouterLink>
  </template>
  <nav class="flex flex-col gap-px">…</nav>
  <template #footer>
    <RouterLink to="/settings" class="btn btn--ghost flex-1 justify-start">Settings</RouterLink>
  </template>
</RSidebar>
```

In an app, the sidebar goes in the shell and the button in the header of each page:

```vue
<!-- App.vue -->
<template>
  <div class="shell">
    <RSidebar label="Navigation" close-label="Close">
      <nav class="flex flex-col gap-px">
        <RouterLink v-for="item in nav" :key="item.to" :to="item.to" class="btn btn--ghost justify-start">
          {{ item.label }}
        </RouterLink>
      </nav>
    </RSidebar>
    <main class="shell__panel">
      <RouterView />
    </main>
  </div>
</template>
```

```vue
<!-- A page -->
<script setup lang="ts">
import { RButton, useSidebar } from '@roku-ui/vue'

const sidebar = useSidebar()
</script>

<template>
  <header class="page-header">
    <div class="page-header__title">
      <RButton class="shell__menu" icon="i-jannchie-menu" label="Menu" size="sm" @click="sidebar.show" />
      <h1 class="page-title">Tracks</h1>
    </div>
  </header>
</template>
```

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RButton, RSidebar } from "@roku-ui/vue";
import { ref } from "vue";

const pages = [
  { id: "library", label: "Library", icon: "i-jannchie-music" },
  { id: "playlists", label: "Playlists", icon: "i-jannchie-list" },
  { id: "settings", label: "Settings", icon: "i-jannchie-settings" },
];
const page = ref("library");
// A shell inside a page needs a drawer of its own; an app uses useSidebar().
const open = ref(false);
</script>

<template>
  <div class="shell relative h-64 w-full overflow-hidden rounded-lg">
    <RSidebar v-slot="{ close }" v-model:open="open" label="Navigation" close-label="Close">
      <p class="group-label px-2 pb-1 pt-1.5">Library</p>
      <nav class="flex flex-col gap-px">
        <RButton
          v-for="item in pages"
          :key="item.id"
          variant="ghost"
          class="justify-start"
          :aria-current="page === item.id ? 'page' : undefined"
          @click="
            page = item.id;
            close();
          "
        >
          <span :class="item.icon" aria-hidden="true" />
          {{ item.label }}
        </RButton>
      </nav>
    </RSidebar>
    <main class="shell__panel">
      <div class="page">
        <header class="page-header">
          <div class="page-header__title">
            <RButton
              class="shell__menu"
              icon="i-jannchie-menu"
              label="Menu"
              size="sm"
              @click="open = true"
            />
            <h1 class="page-title capitalize">
              {{ page }}
            </h1>
          </div>
        </header>
        <div class="page-body text-text-2">
          Narrow the window below 768px: the sidebar goes, and the button opens it as a drawer
        </div>
      </div>
    </main>
  </div>
</template>
```
<!-- demo:end -->

## Notes

- `.shell__menu` shows the button only below 768px, in CSS: it is right from the first
  paint and the same on the server. Put it at the start of the `.page-header__title`.
- A click on a link (`<a href>`, which `RouterLink` renders) inside the drawer closes it.
  For anything else that should close it (a button that switches the view), call the
  `close` the slot gives: `<RSidebar v-slot="{ close }">`.
- As a drawer it is a modal: focus moves to the link marked `aria-current="page"`, else
  to the first thing in it; Tab stays inside; Esc and a press on the scrim close it;
  focus goes back to the button that opened it.
- The drawer exists only below 768px. When the window grows past that while it is open,
  it closes: no scrim or focus trap stays behind. `useSidebar().show()` on a wide screen
  does nothing.
- Without `v-model:open` the sidebar uses `useSidebar()`, one drawer for the app, so a
  page can open it without the state being passed down. Bind `v-model:open` only for a
  second shell, such as one inside a page.
- `shell__side--rail` (the column of icons) goes on the component as on the `<aside>`.
  An `<RResizeHandle>` after it keeps working on a wide screen.
- The `header` is as tall as a `.page-header`. In `.shell--flush` both have a line under
  them, and the two meet across the line between the columns.
- With a `header` or a `footer` the sidebar has no padding of its own: the rows and the
  part that scrolls (`.shell__scroll`) have theirs.
- A plain `<aside class="shell__side">` still works, and is still hidden below 768px
  with nothing in its place.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the sidebar is, for a screen reader: "Navigation". It names the column and the drawer. |
| `closeLabel` | `string` |  | Name of the close button at the top of the drawer, in the user's language. Without it there is no close button; Esc and the scrim still close it. |
| `v-model:open` | `boolean` | `undefined` | Whether the drawer is open. Leave it out in an app: the sidebar then uses the app's one drawer, `useSidebar()`, which a button in any page can open. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `default` | `{ close: () => void; }` | The content: links under .group-label headings, a tree. A click on a link closes the drawer; call `close` for anything else that should (a button that changes the view). |
| `header` | `{ close: () => void; }` | One row that stays at the top while the content scrolls: the name of the app, a switcher. As tall as a .page-header. |
| `footer` | `{ close: () => void; }` | One row that stays at the bottom: the account, the settings, the scheme. |
<!-- api:end -->
