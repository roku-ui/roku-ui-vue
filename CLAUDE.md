# Roku UI

The design language shared by a family of apps, as a Vue 3 package (`@roku-ui/vue`).
A pnpm workspace: the stylesheets and the shared behaviour are apart from Vue, and pilots
for React and Solid 2 are built on the same ones.
Its users are mostly coding agents working in those apps, so what an agent can look up
and check matters as much as the code.

## Layout

`packages/css/` (`@roku-ui/css`, not published, knows no framework):

- `src/tokens.css`: the tokens (dark, then light). `base.css`: element defaults.
  `components.css`: every class. `reset.css`: the reset. `scripts/build-css.mjs` ships
  them in the cascade layer `roku` (the reset in `roku.reset`), the tokens outside any
  layer; the sources have no `@layer` of their own.
- `dev/roku*.css`: the same from source, for the site and the playground: they add the
  layers with `@import … layer()`.
- `src/uno.ts`: the optional UnoCSS preset.

`packages/core/` (`@roku-ui/core`, not published, knows no framework): the behaviour the
framework packages share. A controller (`createSelect`, `createSlider`, …) is given functions
that read the current props and elements, holds its state in a `Store`, and returns event
handlers. It never touches the DOM when it is made, and never assumes when a framework
draws: it asks through `afterRender`.

`packages/spec/` (`@roku-ui/spec`, not published): the behaviour tests that every framework
package runs through a driver of its own (`test/behaviour.test.*`). They look only at the DOM.

`packages/react/`, `packages/solid/` (private until they are complete): pilots for React 19
and Solid 2, of Button, Select, Slider and ToastHost. Their `src/utils/` ties the controllers
to the framework. `v-model` is `value` + `onValueChange` there, and the names have no `R`.

`packages/vue/` (`@roku-ui/vue`, the published package). `scripts/ship.mjs`, last in the
build of each framework package, copies what `css` and `core` build into its `dist`, so an app
installs one package:

- `src/components/R*.vue`: components. They have no `<style>`: all rules are in
  `components.css`, so the classes work without the components.
- `src/composables/`: behaviour shared by components and apps.
- `scripts/manifest.mjs`: generates `manifest.json`, `docs/reference/*`,
  `docs/composables.md`, the API block of `docs/components/*.md`, and `llms.txt`.
- `bin/cli.mjs`: `roku check`, `roku docs` and `roku theme`, which read `manifest.json`;
  `bin/roku.mjs` starts it, and the tests call it without a process.
- `playground/`: the demo app (`pnpm dev`).

At the root:

- `bench/`: the same work timed in Chrome for each framework package; how to run it is at
  the top of `run.mjs`. Compare only the columns of one run.
- `site/`: the documentation site (`pnpm docs:dev`), built with the library. It renders
  `packages/vue/docs/*.md` at build time (`site/markdown.ts`) and serves the same files as Markdown.
  `site/demos/<Name>.vue` is the live example of a component page; `pnpm gen` copies
  its source into `packages/vue/docs/components/<Name>.md`, so the example in the docs is code that
  runs. What the site needs beyond the library (running text, code blocks) is in
  `site/site.css`, under names of its own.

## Rules for changes

- A component exists only where there is behaviour (focus, keyboard, placement, state
  shared across the app). What is only a look is a class.
- Behaviour that is not tied to a framework goes in `packages/core`, with its test in
  `packages/spec`; what is left in a component is its markup and the wiring. Each package is
  written as its framework is, not alike: no ref is read or written while React renders,
  and Solid props are never destructured.
- Memoize for speed only what `pnpm bench` shows to matter.
- A component takes no text of its own: every label is a prop.
- Props come from one vocabulary: `size` (`sm` | `md` | `lg`), `tone`, `label` (the
  accessible name), `icon` (a class name), `wide`, `disabled`, `v-model`, `v-model:open`.
- Descriptions live in the source: the comment above a CSS rule, the comment above a
  token, the JSDoc of a prop, the `//` block at the top of a component. The docs are
  generated from them. After changing any, run `pnpm gen`; the test suite fails when
  the generated files are stale.
- Every class and token has a comment saying when to use it, not what it looks like.
  Markup at the end of the comment is its example: the reference shows it, and the
  site renders it.
- A new component needs `packages/vue/docs/components/<Name>.md` (with the `demo` and `api` markers)
  and `site/demos/<Name>.vue`.
- New rules never use a `--surface-N` to paint a control: use the roles (`--fill*`).
- Removing or renaming a class, token or prop is a breaking change.

## Commands

Run at the root: `pnpm gen`, `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`,
`pnpm dev:react`, `pnpm dev:solid`, `pnpm bench` (after a build). Formatting is
oxfmt's with its defaults (`pnpm fmt`), apart from what `pnpm gen` writes. Linting is oxlint's
default rules with those of each framework (`oxlint.config.ts` at the root, in
`packages/react` and in `packages/solid`); a warning fails CI.

## Releasing

1. Set `version` in `packages/vue/package.json`, run `pnpm gen` and commit it as `version: v<version>`.
2. Tag that commit `v<version>` and push the tag.

`.github/workflows/release.yml` does the rest: it refuses a tag that does not match
`packages/vue/package.json`, runs the checks, and publishes. A prerelease is published under its own
dist-tag (`1.0.0-alpha.0` under `alpha`), never under `latest`. Do not run `npm publish`
by hand without `--tag` for a prerelease.

The documentation site is a Cloudflare Worker that only serves files (`wrangler.jsonc`).
Workers Builds deploys `main` as the live site and gives every other branch a preview.
Its build command, `pnpm docs:build`, is set in the Cloudflare dashboard, which does not
read one from the config; `.node-version` is the Node it builds with. Files that exist
are served as they are (the Markdown pages, `llms.txt`, `manifest.json`). Every page is
built as an HTML file of its own, so its address answers a crawler or an agent as well as
a browser; any other path answers 404 with `404.html`, which is the app.
