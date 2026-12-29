# Roku UI

A quiet, compact design language for apps, made to be used by coding agents as easily as
by people: plain CSS classes and tokens, a few components for behaviour, and docs that
ship inside the package.

```sh
pnpm add @roku-ui/vue@alpha
```

How to use it is in the [README of the Vue package](packages/vue/README.md) and on the
[documentation site](https://roku-ui.jannchie.workers.dev).

## Packages

| Directory                                                              | Package           | What it is                                                                                              |
| ---------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------- |
| [`packages/vue`](packages/vue)                                         | `@roku-ui/vue`    | The components, composables, docs and the `roku` command, with the stylesheets                          |
| [`packages/css`](packages/css)                                         | not published     | The tokens, the classes and the UnoCSS preset, with no framework; shipped inside the framework packages |
| [`packages/core`](packages/core)                                       | not published     | The behaviour the framework packages share, with no framework; bundled into each                        |
| [`packages/react`](packages/react), [`packages/solid`](packages/solid) | not published yet | Pilots for React 19 and Solid 2: Button, Select, Slider, ToastHost                                      |
| [`packages/spec`](packages/spec)                                       | not published     | The behaviour tests that every framework package runs                                                   |
| [`bench`](bench)                                                       | not published     | The same work timed in Chrome for each framework package                                                |
| [`site`](site)                                                         | not published     | The documentation site                                                                                  |

## Develop

```sh
pnpm install
pnpm dev        # the playground, on http://localhost:5199
pnpm dev:react  # that of the React pilot, on http://localhost:5200
pnpm dev:solid  # that of the Solid pilot, on http://localhost:5201
pnpm docs:dev   # the documentation site, on http://localhost:5198
pnpm docs:build # the site as static files, in site/dist
pnpm gen        # regenerate manifest.json, the reference docs and llms.txt
pnpm test
pnpm build
pnpm bench      # after a build; needs Chrome
```

Versions before 1.0 are a different library; their code is on the `legacy` branch.

## License

ISC
