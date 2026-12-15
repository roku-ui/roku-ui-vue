---
name: roku-ui
description: Build or change the interface of a Vue app that uses @roku-ui/vue (Roku UI). Use when writing pages, forms, lists, dialogs, menus or any component in such an app, when choosing a class, token or component, when reviewing its UI code, or when migrating hand-written styles to the library.
---

# Roku UI

A quiet, compact design language: plain CSS tokens and classes do the drawing, a few
Vue components (`R*`) add behaviour. The docs ship inside the package, so they always
match the installed version. Read them there instead of recalling names from memory:
most mistakes with this library are a class or token that sounds right and does not exist.

## Before writing

1. Read `node_modules/@roku-ui/vue/docs/rules.md` (what the design does and never does).
2. Find the pattern in `node_modules/@roku-ui/vue/docs/recipes.md`.
3. Look up exact names: `docs/reference/classes.md`, `docs/reference/tokens.md`,
   `docs/components/<Name>.md`, `docs/composables.md`. `npx roku docs <name>` prints a
   page; `manifest.json` has all of it as data.

## While writing

- What a thing looks like is a class of the library (`btn btn--primary`, `list-row`,
  `field`). Utilities are for layout only (`flex`, `gap-2`, `min-w-0`). A utility wins
  over a class without `!`: the classes are in the cascade layer `roku`. If one does
  not, the styles are loaded in the wrong way (`docs/setup.md`); do not write `!`.
- Behaviour comes from the components: `RDialog`, `RPopover`, `RSelect`, `RMultiSelect`, `RCombobox`, `RCommand`,
  `RDatePicker`, `RNumberField`, `RSecretField`, `RSegmented`, `RTabs`, `RSwitch`, `RButton`, `RSidebar` (the sidebar of the
  shell, a drawer below 768px), and `useConfirm` / `useToast` / `useMenu` for things asked
  for from anywhere. Never `window.confirm`, `alert`, a native `<select>` or
  `<datalist>`, an `<input type="password">` for an API key, a `title` for a tooltip (`v-tooltip`), or a hand-built modal or drawer.
- Colours, radii, durations and z-indexes are tokens: `var(--text-2)`, `var(--radius-md)`.
  Never a hex or `rgb()` value. Controls are painted with `--fill` / `--fill-hover` /
  `--fill-active`, not with a `--surface-N`.
- Controls have no border and no shadow. Lines only separate structure.
- Changing figures take the class `num`. Monospace is for code, IDs and key caps only.
- Every label is passed in by the app (the library has no text): `label`, `close-label`,
  `confirm-label`. Use the app's i18n.
- What the library does not have, write in the app with tokens and a name of its own.
  Do not add a variant to a library block (`btn--huge`) and do not restyle its classes;
  to change the whole app's look, redefine tokens (`docs/theming.md`).

## After writing

Run `npx roku check` (see `docs/check.md`) and fix what it reports: unknown classes,
tokens and props, removed components, colours written by hand, and native controls
where the library has its own (`<select>`, `<datalist>`, `title`, `window.confirm`,
`alert`, `<input type="password">`). Each message says what to write instead.
