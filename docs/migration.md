# Migrating from 0.x

1.0 is a new library under the old name. The old one drew each component with utilities
computed from `color` and `variant` props; this one draws with classes and tokens, and
has components only where there is behaviour. Nothing carries over by renaming an import,
but everything the old library did has a place here.

An app does not have to move: `@roku-ui/vue@0.31.0`, `@roku-ui/preset` and
`@roku-ui/nuxt` stay on npm as they are.

## Setup

| 0.x | 1.0 |
| --- | --- |
| `rokuPreset()` from `@roku-ui/preset` | `presetRoku()` from `@roku-ui/vue/uno`, next to `presetWind4()`: it no longer brings that one in ([setup](setup.md#with-unocss)). Without UnoCSS, only `@roku-ui/vue/style.css` |
| The module `@roku-ui/nuxt` | No module. Add `@roku-ui/vue/style.css` to `css` in `nuxt.config.ts`, and import the components where they are used |
| `<RokuProvider>`, `<ThemeProvider>` | Nothing to wrap. An app themes itself, and a region differs, by redefining tokens ([theming](theming.md)) |
| `<NotificationSystem>`, `<ModalSystem>` | `<RToastHost>`, `<RConfirmHost>` and `<RMenuHost>`, once at the root ([setup](setup.md#hosts)) |

`npx roku check` reports what is imported from the old library, and the tags its Nuxt
module registered (`<RBtn>`), each with what to write instead.

## Components

| 0.x | 1.0 |
| --- | --- |
| `AppShell` and its parts | `.shell` with `RSidebar` and `.shell__panel`; a page is `.page` with a `.page-header` ([recipe](recipes.md#the-app)) |
| `AspectRatio` | `aspect-ratio` in CSS, or the utility `aspect-video` |
| `AutoHeightTransition` | `.fold` with `is-open`; opened by its own heading, `<details class="disclosure">` |
| `Avatar` | `.avatar` |
| `Btn` | [`RButton`](components/RButton.md); `color` and `variant` are one `variant` now |
| `BtnGroup` | [`RSegmented`](components/RSegmented.md). With `unselectable`: `.chip` buttons with `aria-pressed` |
| `Calendar` | [`RCalendar`](components/RCalendar.md). Dates are `YYYY-MM-DD` strings, not `Date` |
| `CalendarInput` | [`RDatePicker`](components/RDatePicker.md) |
| `ChatContainer`, `ChatMessage`, `ChatSystem` | `.chat` and `.message`, with [`RComposer`](components/RComposer.md) and [`RActivity`](components/RActivity.md) ([recipe](recipes.md#a-conversation)) |
| `Checkbox` | `<input class="checkbox" type="checkbox">` in a `.choice` label |
| `Chip`, `Tag` | `.chip`; a tag in a row is `.chip.chip--sm`, with `chip--success` and the like for a status |
| `ColorInput` | [`RColorField`](components/RColorField.md). `#rrggbb` only: there is no RGB or HSL text |
| `ColorSwatch` | `.swatch` |
| `Drawer` | [`RDialog`](components/RDialog.md) with `placement="right"`, `"left"` or `"bottom"` |
| `Dropzone` | [`RDropzone`](components/RDropzone.md) |
| `FullscreenOverlay` | `RDialog` with `size="full"` |
| `Icon` | An icon class: `<span class="i-jannchie-search" aria-hidden="true" />` |
| `Image` | `<img>` |
| `Indicator` | `.indicator` around the thing, with a `.dot` or a `.badge` as its `.indicator__mark`. `ping` is `dot--live` |
| `Menu`, `MenuItem` | [`useMenu`](composables.md#usemenu): the items are data, and one `RMenuHost` draws them |
| `Modal` | `RDialog` |
| `Notification` | `.callout` in the page; `useToast` for one that comes and goes |
| `NumberField` | [`RNumberField`](components/RNumberField.md) |
| `Overlay` | `.overlay-backdrop`. `RDialog` brings its own |
| `Paper` | `.panel` |
| `PinInput` | [`RPinField`](components/RPinField.md); `password` is `masked` |
| `Popover` | [`RPopover`](components/RPopover.md), opened by a press. There is none that opens under the pointer: a touch screen and the keyboard have no hover |
| `Progress` | `.progress`; with `sections`, `.stack-bar` |
| `Rating` | [`RRating`](components/RRating.md); `count` is `max`, `allowHalf` is `half` |
| `SchemeSwitch` | `RButton` with [`useScheme`](theming.md#light-and-dark). The change is instant: there is no circle that grows |
| `ScrollArea` | `overflow: auto`; scrollbars are thin and quiet everywhere |
| `Select` | [`RSelect`](components/RSelect.md); with a search, its `search-label` |
| `SelectArea` | [`useDragSelect`](composables.md#usedragselect) |
| `Slider` | `<input class="slider" type="range">`; set `step` for fixed stops. The marks under it are gone |
| `Step` | `.steps` |
| `Switch` | [`RSwitch`](components/RSwitch.md) |
| `Tabs`, `TabItem` | [`RTabs`](components/RTabs.md): the tabs are `options`, the parts are slots; `direction` is `vertical` |
| `TextField` | `<input class="input">` in a `.field`. `password` for an account is the same input; for a key, [`RSecretField`](components/RSecretField.md) |
| `Tooltip` | [`v-tooltip`](composables.md#vtooltip). Text only: what holds a control is an `RPopover` |
| `TreeList` | [`RTree`](components/RTree.md) |
| `Waterfall`, `VirtualWaterfall` | `Waterfall` from the package `vue-wf`, which the old library passed on |

Every control takes a `label`, its name for a screen reader: the library has no text of
its own.

## Composables and functions

| 0.x | 1.0 |
| --- | --- |
| `Notifications.show({ … })`, `useNotifications()` | [`useToast`](composables.md#usetoast) |
| `useSchemeString()` | `useScheme()`: `scheme` is what shows, `mode` what was chosen |
| `useId()` | `useId` from `vue` |
| `useThemeStyles()` | Tokens, redefined on `:root` or on a class |
| `useScrollHeight()`, `useClientHeight()` | `useElementSize` or `useScroll` of `@vueuse/core` |
| `generateColors()` and the other palette functions | A preset (`data-accent="blue"`), or `--accent` for each scheme, which `roku theme <colour>` makes from one colour; the rest is drawn from it ([theming](theming.md#an-accent-colour)). Categorical colours are `--chart-1` to `--chart-8` |

## Tokens and utilities

| 0.x | 1.0 |
| --- | --- |
| `--r-bg-base`, `bg-base` | `--bg`, `bg-bg` |
| `--r-bg-container`, `bg-container` | `--surface`, or `--surface-2` for a card |
| `--r-bg-elevated`, `bg-elevated` | `--pop` |
| `--r-text-default`, `text-default` | `--text` |
| `--r-text-highlight` | `--text` with weight 500 |
| `--r-text-muted`, `text-muted` | `--text-2` |
| `--r-text-dimmed`, `text-dimmed` | `--text-3` |
| `--r-border-base`, `border-base` | `--line` |
| `--r-bg-primary`, `bg-primary` | `--accent`, with `--accent-contrast` on it |
| `--r-text-error`, `--r-bg-error` | `--danger`, `--danger-soft` |
| `success`, `warning`, `info` | `--success`, `--warning`, `--info`, and their `-soft` |
| `--r-scheme-*` | Nothing: a control reads `--fill`, `--fill-hover`, `--fill-active` |

There is no `secondary` or `tertiary` colour: colour means status here
([rules](rules.md#colour)).

## Between prereleases

What an app already on an earlier `1.0.0-alpha` has to look at.

### After alpha.10

- With `selectable`, `RTable` and `RTree` show no box on a row, except where the pointer is
  coarse. Rows are selected with a press, Ctrl or Shift and a press, Shift and the arrow
  keys, Ctrl+A, or a box dragged over them ([selecting](components/RTable.md#selecting)).
  `v-model:selected` holds what it did, the keys of leaves, but a press on a row now
  replaces it: show what can be done to the selection where it does not move the rows.
- In those, Esc clears a selection and is stopped there; a listener on the window gets the
  next one.
- With `selectable`, `.is-current` is filled with `--fill-hover` and the selected rows with
  `--fill-active`. The text of the rows cannot be selected.
- `useDragSelect` scrolls at the edge, and Esc gives a drag up: put back what was selected
  in the new `onCancel`.

### After alpha.8

- The items of a `submenu` in `useMenu` may have a `submenu` too.
- The `id` of a menu item is `r-menu-item-<level>-<index>`, where it was
  `r-menu-item-<index>`, and the items of a submenu have one as well.

### After alpha.6

- In `.shell--flush`, the line under a `.page-header` is always there, where it used to
  show once the page had scrolled, and the header keeps its full height over a
  `.page-toolbar`. Remove a border of your own there.
- `<mark>` is drawn by the library: a soft tint of `--info` behind the text.
- A part of your own that covers what scrolls under it can read its background from
  `--ground`, the colour of the surface it stands on.
- `RComposer` gives its text area every attribute but `class` and `style`, which stay on
  the box. Shift+Esc no longer stops an answer.
- Columns that are compared or ordered belong in the new `RTable`, whose rows open like
  those of `RTree`. `RTree` itself is unchanged.
- `RSidebar` takes a `header` and a `footer`, which stay while the rest scrolls. Without
  them nothing changes.
