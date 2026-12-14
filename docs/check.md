# Checking

```sh
npx roku check            # checks ./src
npx roku check src app    # or the paths you name
```

Reads `.vue`, `.css`, `.html`, `.ts`, `.tsx`, `.js`, `.jsx` files and reports:

| Rule | Severity | What it finds |
| --- | --- | --- |
| `unknown-class` | error | A variant or part of a block of this library that does not exist: `btn--large`, `dialog__content`. The message lists the ones that do. |
| `unknown-token` | error | `var(--name)` where `--name` is neither a token of this library nor defined anywhere in the files checked. The message suggests the nearest token. |
| `extended-class` | warning | A variant or part the app's own stylesheet added to a block of this library. Rename it. |
| `raw-color` | warning | A colour written by hand in a stylesheet or a `style` attribute, outside the definition of a custom property. |

It exits 1 when there is an error; `--strict` also fails on warnings. `--json` prints the
findings as an array of `{ file, line, column, rule, severity, message }`.

A line containing `roku-ignore` is skipped:

```css
background: #000; /* roku-ignore: the video letterbox is always black */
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
from memory: a class or token that sounds right and does not exist.

## Looking things up

```sh
npx roku docs             # the index
npx roku docs rules       # a guide
npx roku docs RDialog     # a component
npx roku docs classes     # every class
```
