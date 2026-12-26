# Theming

An app changes how it looks by redefining tokens in its own stylesheet, loaded after
`tokens.css` (or `style.css`). It never restyles a class. Every token is listed in
[reference/tokens.md](reference/tokens.md).

The tokens are outside any cascade layer (the classes are in `roku`, see
[setup](setup.md#the-cascade-layer)), so between the library's value and the app's the
later one wins: keep the app's rules outside a layer and after `tokens.css`.

## An accent colour

The accent is neutral by default: near white in dark, near black in light. It is the one
colour of the design, and it goes to few places: the primary action of a view, a chosen
chip, switch or checkbox, the keyboard focus and selected text. Chosen rows, tabs, menus
and hover stay grey.

**A preset** is the quickest, and each is tuned for both schemes:

```html
<html data-accent="blue">
```

`blue`, `violet`, `teal`, `green`, `orange`, `rose`. Text on each reads at 4.5:1 or
more, and each stands out from the page at 3:1 or more, in dark and in light.

**A colour of the app's own** is `--accent`, once for each scheme. What goes with it is
drawn from it: `--accent-hover`, `--accent-contrast` (dark or light text, whichever
reads), `--focus`, `--focus-ring`, `--selection`.

```css
:root {
  --accent: oklch(0.72 0.15 255);
}

:root[data-scheme='light'] {
  --accent: oklch(0.55 0.17 255);
}
```

A brand colour seldom reads in both schemes as it is. `roku theme` keeps its hue and
sets its lightness for each scheme, and says how well it reads:

```sh
npx roku theme '#7c3aed'
```

`roku check` warns of an `--accent` that does not read (`low-contrast`). Set
`--accent-contrast` by hand only for an accent of middle lightness, where neither dark
nor light text reads; `roku theme` never makes one.

A region with an accent of its own carries `data-accent`, with a preset or with
`--accent` beside it, so that what is drawn from the accent is drawn again there:

```html
<section data-accent="rose">…</section>
<section data-accent style="--accent: oklch(0.7 0.12 160)">…</section>
```

The text on the accent is chosen by the accent's lightness where the browser can read
it (relative colours: Chrome 119, Safari 18, Firefox 128). Elsewhere it stays the
neutral accent's, so give `--accent-contrast` by hand if the app must work there.

## Greys that lean to the accent

The greys are a cool zinc: hue 286, with very little chroma. `--neutral-hue` turns them
to another hue and `--neutral-chroma` sets how far they lean (1 as designed, 0 pure
grey, 2 to 4 a tint that shows). An app with a coloured accent can lean the greys to its
hue; `roku theme --tint` writes both.

```css
:root {
  --neutral-hue: 255;
  --neutral-chroma: 3;
}
```

## Sharper or rounder

```css
:root {
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
}
```

## Fonts

```css
:root {
  --font-sans: 'IBM Plex Sans', system-ui, sans-serif;
}
```

Keep the CJK fallbacks of the default value if the app shows Chinese or Japanese.

## Layout

`--page-pad`, `--page-narrow`, `--sidebar-w` and `--sidebar-rail-w` set the page padding,
the reading width of a narrow page and the sidebar widths.

## A region that differs

Tokens are inherited, so a subtree can redefine them: a player bar that is always dark
in a light app, a preview pane with its own accent.

```css
.player {
  --fill: #2d2d32;
  --fill-hover: #35353b;
  --text: #ededf0;
}
```

## Light and dark

Dark is the default. `<html data-scheme="light">` switches to light. `useScheme()` sets
that attribute from the user's choice (kept in `localStorage`) and from the device:

```vue
<script setup lang="ts">
import { RButton, useScheme } from '@roku-ui/vue'

const { mode, scheme, cycle } = useScheme()
// mode:   'system' | 'light' | 'dark', what the user chose; assign to change it
// scheme: 'light' | 'dark', what is showing
// cycle:  system -> light -> dark -> system
</script>

<template>
  <RButton icon="i-jannchie-sun" label="Change scheme" @click="cycle" />
</template>
```

The change is instant. Controls have colour transitions for hover and press, and
`useScheme()` turns them off for the moment of the change, so nothing fades from one
scheme to the other. An app that sets `data-scheme` by hand does the same:

```ts
const root = document.documentElement
root.dataset.schemeSwitching = ''
root.dataset.scheme = 'light'
void getComputedStyle(root).color // take the new colours now, with transitions off
delete root.dataset.schemeSwitching
```

To avoid a flash of the wrong scheme before the app starts, set the attribute from an
inline script in `index.html`. `schemeScript()` returns that script as a string, for a
build step or a server template to inline:

```ts
import { schemeScript } from '@roku-ui/vue'

const html = template.replace('<!--scheme-->', `<script>${schemeScript()}</script>`)
```

An app with a single scheme sets `data-scheme` on `<html>` by hand and does not call
`useScheme()`.

When an app defines colours of its own, it defines them for both schemes.
