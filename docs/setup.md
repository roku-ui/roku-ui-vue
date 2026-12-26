# Setup

```sh
pnpm add @roku-ui/vue@alpha
```

1.0 is in prerelease: without `@alpha`, npm installs 0.31, the old library. Vue 3.5 or
later. There is no plugin to install and no provider to wrap the app in:
load the stylesheet, write the classes, import the components you use.

## Styles

### Without a utility framework

```ts
// main.ts
import '@roku-ui/vue/style.css'
```

One file: a small reset, the classes, the tokens.

### The cascade layer

The library's rules are in the CSS cascade layer `roku`: the classes and the element
defaults in `roku`, the reset in `roku.reset` below them. The tokens are outside any
layer. A rule outside a layer beats a rule in one whatever their selectors, so the
app's own CSS, and utilities written on an element, win over a class:
`<textarea class="input resize-none">` does not resize, although the library's rule is
`textarea.input { resize: vertical }`.

An `!important` declaration in a layer beats one outside any layer. The library uses
`!important` only where it must always win: no transitions while the scheme switches,
reduced motion, and the 16px floor of a field on a touch screen.

### With UnoCSS

The order matters, and it is the whole integration:

```ts
// main.ts
import '@roku-ui/vue/reset.css' // 1. the reset, in roku.reset
import '@roku-ui/vue/components.css' // 2. the classes, in roku
import 'virtual:uno.css' // 3. utilities, outside any layer: they win over a class
import '@roku-ui/vue/tokens.css' // 4. the tokens, after the utilities: they replace the preset's fonts and radii
```

```ts
// uno.config.ts
import { presetRoku } from '@roku-ui/vue/uno'
import { defineConfig, presetWind4 } from 'unocss'

export default defineConfig({
  presets: [presetRoku(), presetWind4()],
})
```

The tokens are outside the layer and after the utilities because the preset defines
theme variables of the same names (`--font-sans`, `--font-mono`, `--radius-*`) outside
any layer: of two such rules, the later one wins.

`presetWind4()` writes a reset of its own into `virtual:uno.css`. Outside a layer it
would win over every class, so `presetRoku()` puts it in `roku.reset` (it sets UnoCSS's
`outputToCssLayers`). An app that sets `outputToCssLayers` itself keeps its setting and
has to put the reset (UnoCSS's `base` layer) in `roku.reset` or below `roku`.
Do not import another reset such as `@unocss/reset/tailwind.css` from JavaScript: it
lands outside any layer. A reset of the app's own goes in a stylesheet, into the layer:
`@import '@unocss/reset/tailwind.css' layer(roku.reset);`.

`presetRoku()` adds colour utilities named after the tokens (`bg-surface-2`,
`bg-fill-hover`, `text-text-2`, `border-line`, `text-danger`) and the Jannchie icon set
as `i-jannchie-<name>` / `i-jannchie-fill-<name>`. The icons need
`pnpm add -D @jannchie/iconify-json`; pass `presetRoku({ icons: false })` to bring your own.

Without UnoCSS, or with icons that are imported one by one, an `icon` prop takes a Vue
component that draws an `<svg>` in place of a class name. With `@jannchie/icons`:

```ts
import type { Icon } from '@jannchie/icons'
import type { FunctionalComponent } from 'vue'
import { JIcon } from '@jannchie/icons-vue'
import { h } from 'vue'

/** An icon of the set as a component: `<RButton :icon="drawn(IconPlay)" label="Play" />`. */
export function drawn(icon: Icon<string>): FunctionalComponent {
  return () => h(JIcon, { icon })
}
```

It is drawn in a `.glyph`, which sizes it. Make it once, outside the template.

Utilities are for layout (`flex`, `gap-2`, `min-w-0`, `mt-auto`). What a thing looks like
comes from a class of this library.

### With Tailwind v4

Tailwind puts its reset in the layer `base` and its utilities in `utilities`. Declare
`roku` between them before importing anything, so the utilities win over a class and
the classes over the reset:

```css
/* app.css */
@layer theme, base, roku, components, utilities;

@import 'tailwindcss';
@import '@roku-ui/vue/reset.css';
@import '@roku-ui/vue/components.css';
@import '@roku-ui/vue/tokens.css';
```

The tokens are outside any layer, so they win over Tailwind's theme variables in
`theme` wherever they are imported.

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
import { RConfirmHost, RMenuHost, RSidebar, RToastHost } from '@roku-ui/vue'
</script>

<template>
  <div class="shell">
    <RSidebar label="Navigation" close-label="Close">…</RSidebar>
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

## Installed on a phone

The `.shell` fills the screen of an app added to the home screen, and keeps clear of the
status bar and the home indicator. iOS reports those two only to a page that asks for the
whole screen, in `index.html`:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
```

Do not give the `.shell` a height in `vh` or `dvh`: an installed iOS app covers the part
that is too much, or leaves a strip below the part that is missing. A browser on a
computer shows neither, so look at it on a phone.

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
