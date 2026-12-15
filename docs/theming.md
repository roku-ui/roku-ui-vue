# Theming

An app changes how it looks by redefining tokens in its own stylesheet, loaded after
`tokens.css` (or `style.css`). It never restyles a class. Every token is listed in
[reference/tokens.md](reference/tokens.md).

The tokens are outside any cascade layer (the classes are in `roku`, see
[setup](setup.md#the-cascade-layer)), so between the library's value and the app's the
later one wins: keep the app's rules outside a layer and after `tokens.css`.

## An accent colour

The accent is neutral by default. A coloured one is three tokens per scheme:

```css
:root {
  --accent: #7c9cff;
  --accent-hover: #93aeff;
  --accent-contrast: #0b1020; /* text on the accent: keep at least 4.5:1 */
}

:root[data-scheme='light'] {
  --accent: #2f4fd8;
  --accent-hover: #2742b8;
  --accent-contrast: #ffffff;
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
