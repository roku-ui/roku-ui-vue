# Roku UI

A quiet, compact design language for Vue 3 apps, made to be used by coding agents as
easily as by people. Plain CSS classes and tokens do the drawing, a few components add
behaviour, and the docs ship inside the package.

## Install

```sh
pnpm add @roku-ui/vue@alpha
```

```ts
// main.ts
import "@roku-ui/vue/style.css";
```

That is all of it: no provider, no plugin, no build step. UnoCSS and Tailwind are
optional; [setup](setup.md) has the load order with them.

## What is in it

- **Tokens**: a ladder of surfaces, role variables for controls, status colours, radii
  and motion. Dark by default, light under `<html data-scheme="light">`. An app changes
  its look by redefining tokens. See the [tokens](reference/tokens.md) and
  [theming](theming.md).
- **Classes**: the app shell, page layout, buttons, fields, chips, lists, panels, empty
  states. A link that looks like a button is `<a class="btn">`. See the [classes](reference/classes.md).
- **Components**, only where there is behaviour: [RButton](components/RButton.md), [RDialog](components/RDialog.md),
  [RPopover](components/RPopover.md), [RSelect](components/RSelect.md),
  [RSegmented](components/RSegmented.md), [RSwitch](components/RSwitch.md),
  [RResizeHandle](components/RResizeHandle.md),
  and the hosts for [confirm](components/RConfirmHost.md),
  [toasts](components/RToastHost.md) and [menus](components/RMenuHost.md).
  Keyboard and screen reader behaviour is built in.

## The look

14px text, 32px controls, 6 / 8 / 12px radii. Controls have no outline and are told
apart by their fill; lines only separate structure; the accent is neutral and colour
means status. The [rules](rules.md) say what the design does and never does, and the
[recipes](recipes.md) have the markup for a page, a form, a list.

## For agents

Everything on this site is Markdown in the package, so what an agent reads always
matches the installed version.

- `node_modules/@roku-ui/vue/llms.txt` indexes the docs, and `manifest.json` lists every
  token, class, component prop and composable as data. This site serves both, with the
  pages as Markdown: [llms.txt](llms.txt), [manifest.json](manifest.json).
- `npx roku docs <name>` prints a page.
- `npx roku check` reports classes and tokens that do not exist, and colours written by
  hand. See [checking](check.md).
- `skill/roku-ui` in the package is a Claude skill: copy it to `.claude/skills/roku-ui/`
  in your app.
