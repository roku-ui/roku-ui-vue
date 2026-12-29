# Recipes

Markup for the things every app has. Layout utilities (`flex`, `gap-2`) are UnoCSS /
Tailwind; without a utility framework, write the same in the app's CSS.

## The app

```vue
<template>
  <div class="shell">
    <RSidebar label="Navigation" close-label="Close">
      <p class="group-label">Library</p>
      <nav class="flex flex-col gap-px">
        <RouterLink v-for="item in nav" :key="item.to" :to="item.to" class="btn btn--ghost justify-start">
          <span :class="item.icon" aria-hidden="true" />
          {{ item.label }}
        </RouterLink>
      </nav>
    </RSidebar>
    <main class="shell__panel">
      <RouterView />
    </main>
  </div>
  <RToastHost />
  <RMenuHost />
  <RConfirmHost confirm-label="Confirm" cancel-label="Cancel" />
</template>
```

The current link is filled by `aria-current="page"`, which `RouterLink` sets.

Below 768px the sidebar is hidden and [`RSidebar`](components/RSidebar.md) opens it as a
drawer. Every page puts the button that opens it first in its title row; `.shell__menu`
shows it only below 768px:

```vue
<script setup lang="ts">
import { RButton, useSidebar } from '@roku-ui/vue'

const sidebar = useSidebar()
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div class="page-header__title">
        <RButton class="shell__menu" icon="i-jannchie-menu" label="Menu" size="sm" @click="sidebar.show" />
        <h1 class="page-title">Tracks</h1>
      </div>
    </header>
    …
  </div>
</template>
```

A click on a link in the drawer closes it. Anything else in the sidebar that navigates
(a button that switches the view) calls the `close` of the slot:
`<RSidebar v-slot="{ close }" …>`.

Add `shell--flush` for the plainer frame (the panel flush with the window, a line
beside the sidebar, a line under the `.page-header` that stays). Give the sidebar a
`header` and its line meets that one. The `.page` has to be the direct child of the
`.shell__panel` for this. To let the user drag the sidebar wider, put an
[`RResizeHandle`](components/RResizeHandle.md) between the two:

```vue
<script setup lang="ts">
import { RResizeHandle, RSidebar } from '@roku-ui/vue'
import { ref } from 'vue'

const sidebar = ref(232)
</script>

<template>
  <div class="shell" :style="{ '--sidebar-w': `${sidebar}px` }">
    <RSidebar label="Navigation" close-label="Close">…</RSidebar>
    <RResizeHandle v-model="sidebar" label="Sidebar width" :min="180" :max="400" storage-key="app:sidebar" />
    <main class="shell__panel">…</main>
  </div>
</template>
```

### A bar at the bottom

A bar across the bottom of the window (a player, the tabs of a phone app) is a
`.shell__bottom`, the last child of the `.shell`. The sidebar and the panel end above it,
and it keeps clear of the home indicator by itself. The tabs that take the place of the
sidebar below 768px are a `.tabbar`:

```vue
<template>
  <div class="shell">
    <RSidebar label="Navigation">…</RSidebar>
    <main class="shell__panel">…</main>
    <div class="shell__bottom md:hidden">
      <nav class="tabbar" aria-label="Navigation">
        <RouterLink v-for="item in nav" :key="item.to" :to="item.to" class="tabbar__item">
          <span :class="item.icon" aria-hidden="true" />
          {{ item.label }}
        </RouterLink>
      </nav>
    </div>
  </div>
</template>
```

## A page with a list

```vue
<template>
  <div class="page">
    <div class="page-top">
      <header class="page-header">
        <div class="page-header__title">
          <RButton class="shell__menu" icon="i-jannchie-menu" label="Menu" size="sm" @click="sidebar.show" />
          <h1 class="page-title">Tracks</h1>
          <span class="page-header__meta num">{{ tracks.length }}</span>
        </div>
        <div class="page-header__actions">
          <RButton icon="i-jannchie-refresh" label="Refresh" @click="reload" />
          <RButton icon="i-jannchie-plus" variant="primary" @click="creating = true">
            New playlist
          </RButton>
        </div>
      </header>
      <div class="page-toolbar">
        <label class="search-field">
          <span class="i-jannchie-search" aria-hidden="true" />
          <input v-model="query" class="search-field__input" type="search" placeholder="Search">
        </label>
        <RSegmented v-model="view" :options="views" label="View" />
        <RSelect v-model="sort" :options="sorts" label="Sort by" />
      </div>
    </div>

    <div class="page-body">
      <ul class="list">
        <li
          v-for="(track, index) in tracks"
          :key="track.id"
          class="list-row"
          @contextmenu="menu.openFromEvent($event, actions(track))"
        >
          <span class="list-row__index num">{{ index + 1 }}</span>
          <img class="list-row__media" :src="track.cover" alt="">
          <div class="list-row__main">
            <p class="list-row__title">{{ track.title }}</p>
            <p class="list-row__sub">{{ track.artist }}</p>
          </div>
          <div class="list-row__actions">
            <RButton
              icon="i-jannchie-dots"
              label="More"
              size="sm"
              @click="menu.openFromAnchor($event.currentTarget as HTMLElement, actions(track))"
            />
          </div>
          <span class="list-row__meta num">{{ track.duration }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>
```

`page-top` makes the header and toolbar stick together; leave it out and only the header
sticks.

## A page inside a folder

Where the list is of one folder, the title row is the path to it. The first level is the
page itself and holds the `h1`; the last is the folder that shows, in a `<span>` with
`aria-current="page"`.

```vue
<template>
  <div class="page-header__title">
    <RButton class="shell__menu" icon="i-jannchie-menu" label="Menu" size="sm" @click="sidebar.show" />
    <nav class="breadcrumb" aria-label="Folder">
      <ol>
        <li>
          <h1 class="page-title">
            <button v-if="path.length > 0" type="button" class="breadcrumb__item" @click="open([])">Tracks</button>
            <span v-else class="breadcrumb__item" aria-current="page">Tracks</span>
          </h1>
        </li>
        <li v-for="(name, index) in path" :key="index">
          <button
            v-if="index < path.length - 1"
            type="button"
            class="breadcrumb__item"
            @click="open(path.slice(0, index + 1))"
          >
            {{ name }}
          </button>
          <span v-else class="breadcrumb__item" aria-current="page">{{ name }}</span>
        </li>
      </ol>
    </nav>
    <span class="page-header__meta num">{{ tracks.length }}</span>
  </div>
</template>
```

- Folders with an address are links: `<RouterLink class="breadcrumb__item" :to="…">`.
- The class draws the `/` between the levels, and a screen reader does not read it. Write
  no separator.
- A name that is too long is cut with an ellipsis. Where the row is too narrow, the levels
  in the middle shorten first, down to a letter; each can still be pressed. Give a level a
  `v-tooltip` with its whole name where that matters.
- In a pane, `breadcrumb breadcrumb--sm breadcrumb--wrap` goes on to another line instead.
  There each level can be a button, with no current one.

## Loading and empty

```vue
<template>
  <ul v-if="loading" class="list" aria-busy="true">
    <li v-for="n in 6" :key="n" class="list-row">
      <span class="skeleton list-row__media" />
      <div class="list-row__main grid gap-1.5">
        <span class="skeleton h-3 w-40" />
        <span class="skeleton h-3 w-24" />
      </div>
    </li>
  </ul>

  <div v-else-if="tracks.length === 0" class="empty-state">
    <span class="empty-icon"><span class="i-jannchie-music" aria-hidden="true" /></span>
    <p class="empty-title">No tracks yet</p>
    <p class="empty-text">Import a folder to start a library.</p>
    <RButton @click="importing = true">Import</RButton>
  </div>

  <ul v-else class="list">…</ul>
</template>
```

A failed load is the same empty state with `empty-icon empty-icon--danger`, what went
wrong in `empty-title`, and a "Try again" button.

## A settings page

A narrow page of sections; each section a panel of rows, one setting per row.

```vue
<template>
  <div class="page page--narrow">
    <header class="page-header">
      <div class="page-header__title">
        <RButton class="shell__menu" icon="i-jannchie-menu" label="Menu" size="sm" @click="sidebar.show" />
        <h1 class="page-title">Settings</h1>
      </div>
    </header>
    <div class="page-body">
      <section class="section">
        <div class="section-head">
          <h2 class="section-title">Playback</h2>
        </div>
        <div class="panel px-4 py-1">
          <div class="form-row">
            <div class="form-row__text">
              <p class="form-row__label">Crossfade</p>
              <p class="form-row__hint">Blend the end of a track into the next.</p>
            </div>
            <RSwitch v-model="crossfade" label="Crossfade" />
          </div>
          <div class="form-row">
            <p class="form-row__label">Quality</p>
            <div class="form-row__control">
              <RSegmented v-model="quality" :options="qualities" label="Quality" size="sm" />
            </div>
          </div>
          <div class="form-row form-row--stack">
            <p class="form-row__label">Library folder</p>
            <input v-model="folder" class="input">
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
```

A panel has no padding of its own: rows of settings take `px-4 py-1`, a list goes edge
to edge.

## A form in a dialog

```vue
<template>
  <RDialog v-model:open="open" title="New playlist" close-label="Close" :dismissible="!saving">
    <form id="new-playlist" class="grid gap-3" @submit.prevent="save">
      <label class="field">
        <span class="field__label">Name</span>
        <input v-model="name" class="input" :aria-invalid="error ? 'true' : undefined">
        <span v-if="error" class="field__hint field__hint--danger">{{ error }}</span>
      </label>
      <div class="field">
        <span class="field__label">Order</span>
        <RSelect v-model="order" :options="orders" label="Order" wide />
      </div>
    </form>
    <template #footer>
      <RButton variant="ghost" :disabled="saving" @click="open = false">Cancel</RButton>
      <RButton variant="primary" type="submit" form="new-playlist" :loading="saving">Create</RButton>
    </template>
  </RDialog>
</template>
```

## A drawer, and a sheet on a phone

A drawer is a dialog at the side of the window: the detail of a thing without leaving the
list, a queue, a filter panel. A sheet is a dialog at the bottom: what a phone shows in
place of a popover. Both are [`RDialog`](components/RDialog.md) with a `placement`, so
focus, Esc and the scrim behave as in any dialog.

```vue
<template>
  <RDialog v-model:open="showQueue" title="Up next" close-label="Close" placement="right">
    <ul class="list">…</ul>
  </RDialog>

  <!-- A popover on a wide screen, a sheet on a narrow one -->
  <RDialog v-model:open="showSort" title="Sort by" close-label="Close" :placement="narrow ? 'bottom' : 'center'" size="sm">
    …
  </RDialog>
</template>
```

## The shortcuts of the app

A dialog that lists what the keys do, opened with `?`. The list is
[`.shortcuts`](reference/classes.md#shortcuts), a key is a `.kbd`. Check
`hasOpenLayer()` before acting on a page-level key, so a key typed into a dialog or a menu
does nothing behind it.

```vue
<script setup lang="ts">
import { hasOpenLayer, RDialog } from '@roku-ui/vue'
import { onBeforeUnmount, onMounted, ref } from 'vue'

const open = ref(false)
const groups = [
  { title: 'Playback', rows: [{ name: 'Play or pause', keys: ['Space'] }, { name: 'Next track', keys: ['Shift', 'N'] }] },
  { title: 'Anywhere', rows: [{ name: 'Search', keys: ['Ctrl', 'K'] }, { name: 'This list', keys: ['?'] }] },
]

function onKey(event: KeyboardEvent): void {
  const typing = (event.target as HTMLElement).closest('input, textarea, [contenteditable]')
  if (event.key === '?' && !typing && !hasOpenLayer()) {
    open.value = true
  }
}
onMounted(() => document.addEventListener('keydown', onKey))
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <RDialog v-model:open="open" title="Keyboard shortcuts" close-label="Close">
    <section v-for="group in groups" :key="group.title" class="section">
      <h3 class="group-label">{{ group.title }}</h3>
      <dl class="shortcuts">
        <div v-for="row in group.rows" :key="row.name" class="shortcuts__row">
          <dt>{{ row.name }}</dt>
          <dd><kbd v-for="cap in row.keys" :key="cap" class="kbd">{{ cap }}</kbd></dd>
        </div>
      </dl>
    </section>
  </RDialog>
</template>
```

## Deleting something

```ts
const { confirm } = useConfirm()
const toast = useToast()

async function remove(track: Track): Promise<void> {
  const yes = await confirm({
    title: `Delete "${track.title}"?`,
    message: 'The file is removed from the library.',
    confirmLabel: 'Delete',
    danger: true,
  })
  if (!yes) {
    return
  }
  await api.remove(track.id)
  toast.show({ message: 'Deleted', action: { label: 'Undo', onSelect: () => api.restore(track.id) } })
}
```

## Filter chips

```vue
<template>
  <div class="flex flex-wrap gap-2" role="group" aria-label="Kind">
    <button
      v-for="kind in kinds"
      :key="kind"
      type="button"
      class="chip"
      :aria-pressed="selected.has(kind)"
      @click="toggle(kind)"
    >
      {{ kind }}
    </button>
  </div>
</template>
```

A status tag is the same class on a `<span>`: `<span class="chip chip--sm chip--success">Synced</span>`.

## Selecting by dragging

A grid of pictures where a box dragged over several selects them. With Shift or Ctrl held
it adds to what is selected. The checkbox on each does the same from the keyboard and on
a touch screen, where a drag scrolls.

```vue
<script setup lang="ts">
import { useDragSelect } from '@roku-ui/vue'
import { ref, useTemplateRef } from 'vue'

const selected = ref(new Set<string>())
let before = new Set<string>()
let kept = new Set<string>()

const grid = useTemplateRef('grid')
const { dragging, style } = useDragSelect(grid, {
  items: '.photo',
  onStart: (event) => {
    kept = selected.value
    before = event.shiftKey || event.ctrlKey ? new Set(selected.value) : new Set()
  },
  onSelect: (items) => {
    selected.value = new Set([...before, ...items.map(item => item.dataset.id!)])
  },
  // Esc gives the drag up.
  onCancel: () => {
    selected.value = kept
  },
})
</script>

<template>
  <div ref="grid" class="photos">
    <div v-for="photo in photos" :key="photo.id" class="photo" :data-id="photo.id">
      <img :src="photo.src" :alt="photo.name" draggable="false">
      <input v-model="selected" class="checkbox" type="checkbox" :value="photo.id" :aria-label="photo.name">
    </div>
    <div v-if="dragging" class="drag-select" :style="style" />
  </div>
</template>
```

## A conversation

A chat with an assistant is one column: what was said scrolls, the composer stays at
the foot. [`RComposer`](components/RComposer.md) has the whole of it running.

```vue
<script setup lang="ts">
import { RActivity, RComposer, useStickToBottom } from '@roku-ui/vue'
import { ref, useTemplateRef } from 'vue'

const draft = ref('')
const scroller = useTemplateRef<HTMLElement>('scroller')
const { following, toBottom } = useStickToBottom(scroller)
</script>

<template>
  <div class="chat">
    <div ref="scroller" class="chat__scroll">
      <div class="chat__column">
        <div class="message message--user">
          <div class="message__body">Why does the build fail on Windows?</div>
        </div>
        <RActivity icon="i-jannchie-terminal" label="Bash" detail="pnpm build" meta="exit 1" tone="failed">
          <div class="code code--wrap"><pre><code>{{ output }}</code></pre></div>
        </RActivity>
        <div class="message">
          <!-- The HTML of your Markdown renderer, with raw HTML turned off. -->
          <div class="message__body prose" v-html="answer" />
        </div>
      </div>
    </div>
    <div class="chat__dock">
      <button v-if="!following" type="button" class="chat__jump" @click="toBottom">Latest</button>
      <div class="chat__column">
        <RComposer v-model="draft" label="Message" send-label="Send" stop-label="Stop" :running="running" @submit="send" @stop="stop" />
      </div>
    </div>
  </div>
</template>
```

- **Who said it** is told by shape, not by a name or an avatar: the person is a filled
  bubble on the right (`.message message--user`), the assistant is plain running text as
  wide as the column (`.message` holding a `.prose`).
- **Answers are Markdown.** The library has no renderer: use the one the app has and put
  its HTML in a `.prose`, which styles plain elements. A code block is a
  [`.code`](reference/classes.md#code) with an [`RButton copy`](components/RButton.md).
- **What the agent does** between the question and the answer (thinking, tool calls) is
  a stack of [`RActivity`](components/RActivity.md) rows, each opening to its detail.
- **Following the end** is [`useStickToBottom`](composables.md#usesticktobottom): call
  `toBottom()` after the person sends, and show `.chat__jump` while `following` is false.
- **Width**: `--chat-width` on the `.chat` or on `:root`.

Asking before a tool runs is a box in the column, over the composer, with the two
answers side by side and the safe one ghost:

```vue
<section class="panel flex flex-col gap-2 p-3" aria-label="Approval">
  <p class="text-sm"><b>Bash</b> wants to run</p>
  <div class="code code--wrap"><pre><code>rm -rf dist</code></pre></div>
  <div class="flex justify-end gap-2">
    <RButton variant="ghost" size="sm" @click="deny">Deny</RButton>
    <RButton variant="primary" size="sm" @click="allow">Allow</RButton>
  </div>
</section>
```

A turn that failed says so in place, with what the provider answered:

```html
<div class="callout callout--danger">
  <span class="i-jannchie-alert-circle" aria-hidden="true"></span>
  <div>The provider closed the connection. Nothing was changed.</div>
</div>
```

## A long conversation

A session of hundreds of turns, each of them Markdown, is slow to open drawn all at
once. Draw it a few turns at a time and keep every turn once drawn: the page opens
at once, and Ctrl F, a selection across turns and a screen reader all still work.
[`useProgressiveFill`](composables.md#useprogressivefill) draws the latest turns
first, so the session opens at its end, and
[`useStickToBottom`](composables.md#usesticktobottom) keeps it there as turns come in.
`.offscreen` on each turn lets the browser skip the layout and paint of the turns out
of view; `--offscreen-size` is about the height of one, for the scrollbar.

<!-- example:start LongConversation -->
```vue
<script setup lang="ts">
import { RButton, useProgressiveFill, useStickToBottom } from "@roku-ui/vue";
import { computed, ref, useTemplateRef } from "vue";

interface Turn {
  id: number;
  prompt: string;
  answer: string[];
}

// A session of 400 turns, answers of one to six paragraphs.
const sentence =
  "The step reads the config, checks each path it names and writes what it found to the log before the next one starts.";
function makeTurn(id: number): Turn {
  return {
    id,
    prompt: `Question ${id + 1}: what does step ${id + 1} do?`,
    answer: Array.from(
      { length: 1 + ((id * 7) % 6) },
      (_, n) => `${n === 0 ? `Step ${id + 1}. ` : ""}${sentence.repeat(1 + ((id + n) % 3))}`,
    ),
  };
}
const turns = ref(Array.from({ length: 400 }, (_, id) => makeTurn(id)));

const scroller = useTemplateRef<HTMLElement>("scroller");
const { following, toBottom } = useStickToBottom(scroller);
// The latest turns first: the session opens at its end.
const { start, end } = useProgressiveFill(() => turns.value.length, { fromEnd: true });
const drawn = computed(() => turns.value.slice(start.value, end.value));

function add(): void {
  turns.value.push(makeTurn(turns.value.length));
  toBottom();
}
</script>

<template>
  <div class="w-full flex flex-col gap-2">
    <div class="flex items-center gap-2">
      <RButton label="Add a turn" size="sm" @click="add" />
      <span class="text-sm text-text-3 tabular-nums"
        >{{ end - start }} of {{ turns.length }} turns drawn</span
      >
    </div>
    <div class="chat" style="height: 26rem">
      <div ref="scroller" class="chat__scroll">
        <div class="chat__column">
          <section
            v-for="turn in drawn"
            :key="turn.id"
            class="offscreen flex flex-col gap-4"
            style="--offscreen-size: 16rem"
          >
            <div class="message message--user">
              <div class="message__body">
                {{ turn.prompt }}
              </div>
            </div>
            <div class="message">
              <div class="message__body prose">
                <p v-for="(paragraph, n) in turn.answer" :key="n">
                  {{ paragraph }}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
      <div class="chat__dock">
        <button v-if="!following" type="button" class="chat__jump" @click="toBottom">
          <span class="ri ri-arrow-down" aria-hidden="true" />
          Latest
        </button>
      </div>
    </div>
  </div>
</template>
```
<!-- example:end -->

A log of tens of thousands of rows, each a component, is too heavy to keep even out of
view: group the rows by a hundred and mount a group only once it nears the view, with
[`useLazyMount`](composables.md#uselazymount). A group not mounted yet is a box of its
height (rows times a row's height); a group mounted stays.

<!-- example:start LongLog -->
```vue
<script setup lang="ts">
import { useLazyMount } from "@roku-ui/vue";
import { computed, useTemplateRef } from "vue";

interface Row {
  seq: number;
  level: "info" | "warn";
  text: string;
}

// 20,000 rows in groups of 100: a group is drawn only once it nears the view.
const rows: Row[] = Array.from({ length: 20_000 }, (_, seq) => ({
  seq,
  level: seq % 37 === 0 ? "warn" : "info",
  text: seq % 37 === 0 ? `retrying request ${seq}` : `fetched page ${seq} in ${10 + (seq % 90)} ms`,
}));
const groups = Array.from({ length: rows.length / 100 }, (_, n) => ({
  start: n * 100,
  rows: rows.slice(n * 100, n * 100 + 100),
}));

const scroller = useTemplateRef<HTMLElement>("scroller");
const lazy = useLazyMount({ root: scroller });
const mounted = computed(() => groups.filter((group) => lazy.has(group.start)).length);
</script>

<template>
  <div class="w-full flex flex-col gap-2">
    <span class="text-sm text-text-3 tabular-nums"
      >{{ mounted }} of {{ groups.length }} groups mounted</span
    >
    <div ref="scroller" class="panel overflow-auto font-mono text-sm" style="height: 20rem">
      <div
        v-for="group in groups"
        :key="group.start"
        :ref="lazy.observe(group.start)"
        :data-group="group.start"
        :style="lazy.has(group.start) ? undefined : { height: `${group.rows.length * 1.5}rem` }"
      >
        <template v-if="lazy.has(group.start)">
          <div
            v-for="row in group.rows"
            :key="row.seq"
            class="flex gap-3 px-3"
            style="height: 1.5rem; line-height: 1.5rem"
          >
            <span class="text-text-3">{{ row.seq }}</span>
            <span :class="row.level === 'warn' ? 'text-warning' : 'text-text-2'">{{
              row.text
            }}</span>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
```
<!-- example:end -->

Past that, a session where every row stays heavy, use a virtualizer
([virtua](https://github.com/inokawa/virtua)) and give up what only a page of drawn
turns has: Ctrl F finds only what is drawn. Then:

- `.chat__scroll--virtual` on the box that scrolls, and the padding on a box inside:
  a virtualizer measures only its content.
- The answer being written goes after the virtualizer, not in it, or it is measured
  again on every token; it joins the list once it is done.
- `useStickToBottom(box, { toEnd: () => list.scrollToIndex(last, { align: 'end' }) })`:
  the end is landed on again each frame until the rows there are measured.
- The keys go to the list, not to a row, which unmounts when it scrolls out:
  [`useListCursor`](composables.md#uselistcursor) names the row the reader is on with
  `aria-activedescendant`.

## The providers of a model

Where an app calls a language model, the person sets up who serves it: a provider, its
key, the model. Two screens in one place: the list, and one provider's settings in its
place. Not an accordion (the form pushes the rest of the list off the screen) and not a
dialog over the settings.

The list answers "which of these can I use?": grouped by whether a key is in hand, each
row saying where its key comes from.

```vue
<script setup lang="ts">
import { RButton, RCombobox, RSecretField } from '@roku-ui/vue'
import { computed, ref } from 'vue'

// What the server tells the page. The key is not in it: only where it comes from.
interface Provider {
  id: string
  name: string
  keySource: 'stored' | 'env' | 'none'
  baseUrl: string
  model: string
}

const providers = ref<Provider[]>([])
const defaultId = ref<string>()
const openId = ref<string>()
const open = computed(() => providers.value.find(provider => provider.id === openId.value))

const groups = computed(() => [
  { title: 'Ready', rows: providers.value.filter(provider => provider.keySource !== 'none') },
  { title: 'Need a key', rows: providers.value.filter(provider => provider.keySource === 'none') },
].filter(group => group.rows.length > 0))

const keyLine = { stored: 'Key kept on this machine', env: 'Key read from the environment', none: 'No key yet' }

const newKey = ref('')
const models = ref<string[]>([])
const loadingModels = ref(false)
const testing = ref(false)
const tested = ref<{ ok: boolean, text: string }>()

// removeKey, loadModels and test call the server: they are the app's.
</script>

<template>
  <template v-if="!open">
    <section v-for="group in groups" :key="group.title" class="section">
      <div class="section-head">
        <h2 class="section-title">{{ group.title }}</h2>
      </div>
      <div class="panel">
        <div class="list">
          <button v-for="provider in group.rows" :key="provider.id" type="button" class="list-row" @click="openId = provider.id">
            <span class="avatar avatar--sm">{{ provider.name[0] }}</span>
            <span class="list-row__main">
              <span class="list-row__title">{{ provider.name }}</span>
              <span class="list-row__sub">{{ keyLine[provider.keySource] }}</span>
            </span>
            <span v-if="provider.id === defaultId" class="chip chip--sm">Default</span>
            <span class="ri ri-chevron-right text-text-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  </template>

  <template v-else>
    <div class="section-head">
      <div class="flex items-center gap-2">
        <RButton icon="i-jannchie-chevron-left" label="All providers" @click="openId = undefined" />
        <h2 class="section-title">{{ open.name }}</h2>
      </div>
      <span v-if="open.id === defaultId" class="chip chip--sm">Default</span>
      <RButton v-else :disabled="open.keySource === 'none'" @click="defaultId = open.id">Make default</RButton>
    </div>
    <div class="panel px-4 py-1">
      <div class="form-row">
        <div class="form-row__text">
          <p class="form-row__label">API key</p>
          <p class="form-row__hint">{{ keyLine[open.keySource] }}</p>
        </div>
        <div class="form-row__control">
          <RSecretField
            v-model="newKey"
            label="API key"
            :stored="open.keySource === 'stored'"
            reveal-label="Show the key"
            clear-label="Remove the key"
            class="w-72"
            @clear="removeKey(open)"
          />
        </div>
      </div>
      <div class="form-row">
        <p class="form-row__label">Base URL</p>
        <div class="form-row__control">
          <input v-model.trim="open.baseUrl" class="input w-72 font-mono" spellcheck="false" placeholder="Default">
        </div>
      </div>
      <div class="form-row">
        <p class="form-row__label">Model</p>
        <div class="form-row__control">
          <RCombobox v-model="open.model" :options="models" label="Model" class="w-72 font-mono" spellcheck="false" />
          <RButton icon="i-jannchie-refresh" label="Ask the provider for its models" :loading="loadingModels" @click="loadModels(open)" />
        </div>
      </div>
      <div class="form-row">
        <div class="form-row__text">
          <p class="form-row__label">Connection</p>
          <p v-if="tested" class="form-row__hint" :class="tested.ok ? 'text-success' : 'text-danger'">{{ tested.text }}</p>
        </div>
        <div class="form-row__control">
          <RButton :loading="testing" @click="test(open)">Test</RButton>
        </div>
      </div>
    </div>
  </template>
</template>
```

- **The key is written, never read.** [`RSecretField`](components/RSecretField.md) holds
  only what is being typed. The server answers with where the key comes from, and the
  page says that in the hint: kept here, read from an environment variable (name it),
  or none. A page that held the key could leak it into a screenshot or a bug report.
- **The model is typed or picked.** An id the provider's list does not have is still a
  valid answer, so it is an [`RCombobox`](components/RCombobox.md), in the monospace
  font, with a button beside it that asks the provider for its list.
- **A test answers in place**: the button shows it is running (`loading`), and the hint
  of the row says what came back, in `text-success` or `text-danger`. Not a toast: the
  answer belongs to the row.
- **One provider is the default**, marked with a `.chip` on its row and in its settings.
  Making another the default is the button in that place, off while it has no key.
- **Fetching, saving and the shape of a provider are the app's.** The library draws the
  screen; it knows no provider.

Where the model is switched in a conversation, it is an [`RSelect`](components/RSelect.md)
under the composer whose options carry their provider as `group`, the providers without
a key last:

```vue
<RSelect v-model="model" :options="models" label="Model" size="sm" />
```

```ts
const models = [
  { value: 'anthropic/claude-opus-5-5', label: 'Claude Opus 5.5', group: 'Anthropic' },
  { value: 'anthropic/claude-haiku-5-5', label: 'Claude Haiku 5.5', group: 'Anthropic' },
  { value: 'local/small', label: 'small', group: 'On this machine' },
]
```

## Something the library does not have

Write it in the app from tokens, in the same vocabulary. A progress bar:

```vue
<template>
  <div class="progress" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100">
    <div class="progress__bar" :style="{ width: `${percent}%` }" />
  </div>
</template>

<style scoped>
.progress {
  height: 0.25rem;
  overflow: hidden;
  border-radius: var(--radius-full);
  background: var(--groove);
}

.progress__bar {
  height: 100%;
  border-radius: inherit;
  background: var(--accent);
  transition: width var(--duration-base) var(--ease);
}
</style>
```
