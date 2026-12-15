# Roku UI

A quiet, compact design language for Vue 3 apps, made to be used by coding agents as
easily as by people: plain CSS classes and tokens, a few components for behaviour, and
docs that ship inside the package.

```sh
pnpm add @roku-ui/vue@alpha
```

```ts
// main.ts
import '@roku-ui/vue/style.css'
```

```vue
<script setup lang="ts">
import { RDialog, RSwitch, RToastHost, useToast } from '@roku-ui/vue'
import { ref } from 'vue'

const open = ref(false)
const shuffle = ref(true)
const toast = useToast()
</script>

<template>
  <button type="button" class="btn btn--primary" @click="open = true">New playlist</button>

  <RDialog v-model:open="open" title="New playlist" close-label="Close">
    <label class="field">
      <span class="field__label">Name</span>
      <input class="input">
    </label>
    <div class="form-row">
      <span class="form-row__label">Shuffle</span>
      <RSwitch v-model="shuffle" label="Shuffle" />
    </div>
    <template #footer>
      <button type="button" class="btn btn--ghost" @click="open = false">Cancel</button>
      <button type="button" class="btn btn--primary" @click="open = false; toast.show('Created')">Create</button>
    </template>
  </RDialog>

  <RToastHost />
</template>
```

No provider, no plugin, no required build step. UnoCSS and Tailwind are optional; see
[setup](docs/setup.md) for the load order with them.

## What is in it

- **Tokens** ([reference](docs/reference/tokens.md)): a ladder of surfaces, role
  variables for controls, status colours, radii, motion. Dark by default, light under
  `<html data-scheme="light">`. An app themes itself by redefining tokens.
- **Classes** ([reference](docs/reference/classes.md)): the app shell, page layout,
  buttons, fields, checkboxes, sliders, chips, lists, tables, panels, empty states. A link that looks like a button is `<a class="btn">`.
- **Components**, only where there is behaviour: `RButton`, `RDialog`, `RDropzone`, `RSecretField`, `RPopover`, `RSelect`,
  `RMultiSelect`, `RCombobox`, `RCommand`, `RCalendar`, `RDatePicker`, `RNumberField`, `RColorField`, `RPinField`, `RRating`, `RSegmented`, `RTabs`, `RTable`, `RTree`, `RSwitch`, `RSidebar`, `RResizeHandle`, the parts of a conversation
  (`RComposer`, `RActivity`), and the hosts for `useConfirm`, `useToast`
  and `useMenu`. Keyboard and screen reader behaviour is built in.

## The look

14px text, 32px controls, 6 / 8 / 12px radii. Controls have no outline and are told
apart by their fill; lines only separate structure; the accent is neutral and colour
means status. The whole set of rules is [docs/rules.md](docs/rules.md).

## For agents

- [`llms.txt`](llms.txt) indexes the docs; [`manifest.json`](manifest.json) lists every
  token, class, component prop and composable as data. Both are generated from the
  sources and ship in the package.
- `npx roku docs <name>` prints a page of the docs for the installed version.
- `npx roku check` reports classes, tokens and props that do not exist, colours written
  by hand, and the native controls the rules replace (`<select>`, `title`,
  `window.confirm`), each with what to write instead ([docs/check.md](docs/check.md)).
- [`skill/roku-ui`](skill/roku-ui/SKILL.md) is a Claude skill: copy it to
  `.claude/skills/roku-ui/` in your app.

## Develop

```sh
pnpm install
pnpm dev        # the playground, on http://localhost:5199
pnpm docs:dev   # the documentation site, on http://localhost:5198
pnpm docs:build # the site as static files, in site/dist
pnpm gen        # regenerate manifest.json, the reference docs and llms.txt
pnpm test
pnpm build
```

Versions before 1.0 are a different library; their code is on the `legacy` branch.

## License

ISC
