# Checking

```sh
npx roku check            # checks ./src
npx roku check src app    # or the paths you name
```

Reads `.vue`, `.css`, `.html`, `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs` files and reports names
that do not exist:

| Rule | Severity | What it finds |
| --- | --- | --- |
| `unknown-class` | error | A variant or part of a block of this library that does not exist: `btn--large`, `dialog__content`. The message lists the ones that do. |
| `unknown-token` | error | `var(--name)` where `--name` is neither a token of this library nor defined anywhere in the files checked. The message suggests the nearest token. |
| `extended-class` | warning | A variant or part the app's own stylesheet added to a block of this library. Rename it. |
| `raw-color` | warning | A colour written by hand in a stylesheet or a `style` attribute, outside the definition of a custom property. |
| `removed-component` | error | A component an earlier version had: `RIconButton`, `RCopyButton` (both are `RButton` now). Also what the library had before 1.0, where it is imported from `@roku-ui/vue` or `@roku-ui/preset`, or written as its Nuxt module named it (`<RBtn>`); [what replaced it](migration.md). |
| `removed-prop` | error | A prop that was renamed: `<RTabs :tabs>` is `:options`. |

And what the [rules](rules.md#choosing-a-control) say never to write:

| Rule | Severity | What it finds |
| --- | --- | --- |
| `native-select` | error | A `<select>`. Use `RSelect`, or `RMultiSelect` for `<select multiple>`. |
| `native-datalist` | error | A `<datalist>`, or an `<input list>`. Use `RCombobox`. |
| `native-dialog` | error | `window.confirm()`, `alert()`, `prompt()`, with or without `window.`. Use `useConfirm`, `useToast`, or an `RDialog` with a field. A `confirm` the file declares or imports, such as the one `useConfirm()` returns, is not reported. |
| `native-title` | warning | A `title` or `:title` on an HTML element, which the browser shows as its own tooltip. Use `v-tooltip`; an `RButton` shows its `label` that way. Not reported on components (`<RDialog title>`), nor where `title` is not a tooltip: `<abbr>`, `<dfn>`, `<iframe>`, `<input pattern>`, an SVG `<title>`. |
| `native-secret` | warning | An `<input type="password">` (or a `:type` that can be `'password'`) for a secret of a service. Use `RSecretField`. The password of the app's own account is not reported when the field says so with `autocomplete="current-password"` or `"new-password"`. |
| `native-field` | warning | An `<input type="number">`, which changes under the scroll wheel and hands back a string, an `<input type="date">`, whose calendar is the system's, or an `<input type="time">`, which each browser steps in its own way. Use `RNumberField`, `RDatePicker`, `RTimeField`. |
| `heavy-weight` | warning | A weight above 500: `font-weight: 600` or `bold` in a stylesheet, `font-semibold`, `font-bold` in a `class`. The design has two weights, 400 and 500. |
| `low-contrast` | warning | An `--accent` the app sets, as a colour written out, that text on it does not read on at 4.5:1 or that does not stand out from the page at 3:1, in the scheme of its rule (`data-scheme='light'` in the selector, or dark). `roku theme <colour>` makes one that does. |

Every message says what to write instead and which page to read (`roku docs RSelect`).
The markup rules read the `<template>` of a `.vue` file and the markup of a `.html`
file; `native-dialog` reads script. Neither reads comments or the contents of strings.

It exits 1 when there is an error; `--strict` also fails on warnings. `--json` prints the
findings as an array of `{ file, line, column, rule, severity, message }`.

A line containing `roku-ignore` is skipped:

```css
background: #000; /* roku-ignore: the video letterbox is always black */
```

```vue
<select v-model="lang"> <!-- roku-ignore: a page that shows the native control -->
```

Run it after writing interface code, and in CI next to the linter:

```json
{
  "scripts": {
    "lint:ui": "roku check"
  }
}
```

It is a text scan, not a compiler: it does not know which elements a class ends up on,
and it cannot tell that a design is good. It catches the mistakes that are easy to make
from memory: a class, token or prop that sounds right and does not exist, and the native
control the browser offers where this library has its own.

## Looking things up

```sh
npx roku docs             # the index
npx roku docs rules       # a guide
npx roku docs RDialog     # a component
npx roku docs classes     # every class
```
