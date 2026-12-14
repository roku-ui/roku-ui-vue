# Setup

```sh
pnpm add @roku-ui/vue
```

Vue 3.5 or later. There is no plugin to install and no provider to wrap the app in:
load the stylesheet, write the classes, import the components you use.

## Styles

### Without a utility framework

```ts
// main.ts
import '@roku-ui/vue/style.css'
```

One file: a small reset, the classes, the tokens.

### With UnoCSS (or Tailwind)

The order matters, and it is the whole integration:

```ts
// main.ts
import '@unocss/reset/tailwind.css' // 1. a reset
import '@roku-ui/vue/components.css' // 2. the classes
import 'virtual:uno.css' // 3. utilities: written on an element, they win over a class
import '@roku-ui/vue/tokens.css' // 4. the tokens: they replace the preset's fonts and radii
```

```ts
// uno.config.ts
import { presetRoku } from '@roku-ui/vue/uno'
import { defineConfig, presetWind4 } from 'unocss'

export default defineConfig({
  presets: [presetRoku(), presetWind4()],
})
```

`presetRoku()` adds colour utilities named after the tokens (`bg-surface-2`,
`bg-fill-hover`, `text-text-2`, `border-line`, `text-danger`) and the Jannchie icon set
as `i-jannchie-<name>` / `i-jannchie-fill-<name>`. The icons need
`pnpm add -D @jannchie/iconify-json`; pass `presetRoku({ icons: false })` to bring your own.

Utilities are for layout (`flex`, `gap-2`, `min-w-0`, `mt-auto`). What a thing looks like
comes from a class of this library.

## Fonts

The body font is Inter, falling back to the system's CJK faces. The library does not
bundle it: load it in `index.html`, or leave it out and the system font is used.

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap">
```

Only weights 400 and 500 are used.

## Hosts

Three things are asked for from anywhere in the app and drawn in one place. Mount their
hosts once, at the root; mount only the ones the app uses.

```vue
<!-- App.vue -->
<script setup lang="ts">
import { RConfirmHost, RMenuHost, RToastHost } from '@roku-ui/vue'
</script>

<template>
  <div class="shell">
    <aside class="shell__side">…</aside>
    <main class="shell__panel">
      <RouterView />
    </main>
  </div>

  <RToastHost />
  <RMenuHost />
  <RConfirmHost confirm-label="Confirm" cancel-label="Cancel" />
</template>
```

| Host | Asked for with |
| --- | --- |
| `RToastHost` | `useToast().show('Saved')` |
| `RConfirmHost` | `await useConfirm().confirm({ title: 'Delete it?' })` |
| `RMenuHost` | `useMenu().openFromEvent(event, items)` |

## Light and dark

Dark is the default. To follow the device and let the user choose, see
[theming](theming.md#light-and-dark).

## Text

The library contains no words. Every label a component shows is a prop (`label`,
`close-label`, `confirm-label`), so the app's own i18n supplies it.

## For agents

- `node_modules/@roku-ui/vue/llms.txt` indexes these docs; `manifest.json` has every
  token, class and component as data.
- `npx roku docs <name>` prints a page; `npx roku check` finds classes and tokens that do
  not exist ([checking](check.md)).
- `skill/roku-ui/` is a Claude skill: copy it to `.claude/skills/roku-ui/` in the app.
