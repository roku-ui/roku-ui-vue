# RTabs

Parts of a view, one shown at a time: the sections of a settings dialog, the editors of
a record. A row of tabs over the part they show, or with `vertical` a rail down its side.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import type { TabOption } from '@roku-ui/vue'
import { RSwitch, RTabs } from '@roku-ui/vue'
import { ref } from 'vue'

type Section = 'general' | 'providers' | 'sandbox'

const sections: TabOption<Section>[] = [
  { value: 'general', label: 'General', icon: 'i-jannchie-settings' },
  { value: 'providers', label: 'Providers', icon: 'i-jannchie-cloud', note: '3' },
  { value: 'sandbox', label: 'Sandbox', icon: 'i-jannchie-shield', disabled: true },
]
const section = ref<Section>('general')
const sounds = ref(true)

const views: TabOption[] = [
  { value: 'text', label: 'Text' },
  { value: 'source', label: 'Source' },
]
const view = ref('text')
</script>

<template>
  <!-- A rail down the side: one slot per tab, named after its value -->
  <RTabs v-model="section" :options="sections" label="Settings" vertical class="w-full">
    <template #general>
      <div class="form-row">
        <span>Play a sound when an answer is ready</span>
        <RSwitch v-model="sounds" label="Sounds" />
      </div>
    </template>
    <template #providers>
      <p class="text-text-3 m-0 text-sm">
        Three providers are set up.
      </p>
    </template>
  </RTabs>

  <!-- A row over the part: one slot for them all, told the chosen value -->
  <RTabs v-model="view" :options="views" label="Greeting" class="w-full">
    <template #default="{ value }">
      <p class="text-text-3 m-0 text-sm">
        The greeting as {{ value }}.
      </p>
    </template>
  </RTabs>
</template>
```
<!-- demo:end -->

## Notes

- The part of a tab is a slot named after its `value`. When the parts differ little, write
  one default slot instead: it is told the chosen `value`.
- Only the chosen part is rendered. Keep what must survive a switch (a draft) in the
  parent, not in the part.
- `vertical` suits more than a few tabs or a settings page; on a narrow screen the rail
  turns back into a row that scrolls sideways.
- Not for a value. Where the options draw or count the same content another way (list or
  grid, a time range), use [`RSegmented`](RSegmented.md).
- For tabs that are pages with an address, write the classes by hand:
  `<nav class="tabs__list" aria-label="Settings">` with `<RouterLink class="tabs__tab">`
  (the active link gets `aria-current="page"`).
- `label` is read by a screen reader; it is not drawn.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `options` (required) | `readonly TabOption<T>[]` |  | The tabs, in order. |
| `label` (required) | `string` |  | What the tabs divide, for a screen reader: "Settings", "Character". |
| `vertical` | `boolean` |  | A rail down the side of the part instead of a row over it: for more than a few tabs, or a settings page. |
| `v-model` (required) | `T` |  | The value of the chosen tab. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `default` | `{ value: T; }` | The part, when one slot shows them all: it is told the chosen value. |
<!-- api:end -->
