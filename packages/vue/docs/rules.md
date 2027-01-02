# Rules

What this design does and what it never does. Read before writing interface code.

## The shape of an app

- A sidebar on the app base (`--bg`), the page in an inset panel one step lighter
  (`--surface`), cards on the page another step up (`--surface-2`). Depth is that ladder
  of greys; there are no shadows on anything that is not floating.
- The frame is `.shell`. As written the panel is inset: it floats on the base with a
  margin and round corners. `.shell shell--flush` is the plainer frame: the panel reaches
  the edges and one line separates it from the sidebar. An app picks one and keeps it.
- The sidebar is `<RSidebar>`. Below 768px it is hidden, and a menu button at the start
  of each page's title row (`.shell__menu`, shown only there) opens it as a drawer from
  the left. The app writes the sidebar once; it brings no other navigation for a
  narrow screen.
- A page is `.page` > `.page-header` + optional `.page-toolbar` + `.page-body`. The
  header is one compact row: the title and a count on the left, actions on the right.
- Form-like pages (settings, an editor) are `.page page--narrow`. Lists and tables take
  the whole panel.

## Density

- Body text is 14px (`0.875rem`); secondary text 13px or 12px. Nothing is larger than a
  page title (17px, weight 500). Hierarchy comes from weight and colour, not from size.
- Only two weights: 400 and 500. No bold, no uppercase labels, no letter-spacing.
- Controls are 32px tall (`2rem`); `--sm` is 28px, for use inside a row. On a touch
  screen they grow to 40px by themselves.
- Radii: 6px inside a control, 8px for controls of every size, 12px for boxes, so
  controls in one row have the same corners. Tags and switches are pills.
- Gaps come from a short scale: `0.25rem` inside a control, `0.5rem` between controls,
  `0.75rem` to `1rem` inside a box, `1.5rem` to `2rem` between sections.

## Fills, not outlines

- A control has no border. It is a fill (`--fill`), one step lighter on hover
  (`--fill-hover`), another when pressed or chosen (`--fill-active`).
- Paint controls with the role tokens (`--fill*`, `--groove`, `--placeholder`), never
  with a `--surface-N`: inside `.panel`, `.dialog` and `.popover` the roles step up by
  themselves, so a control never sinks into the box it sits on.
- Lines (`--line`) only separate structure: the edge of the page panel, a divider
  between groups, the border of a floating layer. Never around a button, a field, a
  card or a row.
- The selected one of a group is a filled block. Nothing is marked by an underline or a
  coloured edge.

## Colour

- The accent is neutral by default: near white in dark, near black in light. An app sets
  its own with a preset (`data-accent="blue"`) or `--accent` ([theming](theming.md)).
  It is the fill of the one primary action of a view (`btn btn--primary`) and of a
  chosen chip or switch, the focus and selected text, and nothing else: chosen rows,
  tabs and menus stay grey. One primary action per view.
- Colour means status and nothing else: `--danger`, `--success`, `--warning`, `--info`,
  as text or icon over the matching `-soft` fill. Do not use colour to decorate.
- Never write a colour by hand (`#fff`, `rgb(…)`). Read a token. An app that needs a
  colour of its own defines a custom property for it once.
- No gradients, no glows, no blurred glass.

## Type

- Figures that change (counts, durations, prices, table columns) use the body font with
  `.num` (`font-variant-numeric: tabular-nums`). Not a monospace font.
- Monospace (`--font-mono`) is for text that must line up by character: code, terminal
  output, hashes, IDs, key caps. Not for labels, buttons or headings.
- Sentence case everywhere: "New playlist", not "New Playlist".

## Icons

- One icon set, drawn at `1em`-relative sizes the classes already set; an icon inside a
  `.btn` or `.menu__item` needs no size of its own.
- Decorative icons carry `aria-hidden="true"`. A button with only an icon is an
  `RButton` without text, which needs a `label`.

## Choosing a control

| To | Use |
| --- | --- |
| Trigger an action | `RButton`; the main one `variant="primary"`, a destructive one `variant="danger"` |
| An action with only an icon | `RButton` with an `icon`, a `label` and no text |
| Copy a text | `RButton` with `copy` |
| A link that looks like a button | `<a class="btn">` |
| A value with 2 to 4 options: list or grid, a time range | `RSegmented` |
| Parts of a view, each with content of its own, one shown at a time | `RTabs`; where each is a page, links in a `.tabs__list` |
| One of many options | `RSelect` (never a native `<select>`); `group` on the options puts them under headings |
| Several of many options, as a filter | `RMultiSelect` |
| Anything in the app, found by typing | `RCommand`, opened by Ctrl K and a `.search-trigger` |
| The places of a phone app, in place of the sidebar | `.tabbar` in the `.shell__bottom` |
| An action and the menu of its variants, joined | `.btn-group` |
| Text, with values on offer | `RCombobox` (never a `<datalist>`) |
| A person or a thing found on the server by typing | `RCombobox` with `filter` off, an `icon`, and the `option` slot |
| A text with a fixed start or end: `https://`, a domain | `.input-group` |
| A title or a name, edited where it stands | `REditable` |
| A date, several days, a range of days | `RDatePicker` (never an `<input type="date">`); standing in the page, `RCalendar` |
| A time of day | `RTimeField` (never an `<input type="time">`) |
| Several values of any kind, typed: labels, addresses | `RTagField` |
| Several things that can each be on, sent together | `<input class="checkbox" type="checkbox">` in a `.choice` label |
| One of several, as a list down a form | `<input class="radio" type="radio">` in a `.choice` label |
| An amount on a scale | `<input class="slider" type="range">`; with marks under it, or a range from and to, `RSlider` |
| A number that has to be exact | `RNumberField` (never an `<input type="number">`) |
| A setting that applies at once | `RSwitch` |
| Filter by a set of tags | `<button class="chip">` with `aria-pressed` |
| Select things by dragging a box over them | `useDragSelect`, with a checkbox on each as well; rows, `selectable` on `RTable` or `RTree` |
| A list of actions on a thing | `useMenu` (and a "more" `RButton` that opens it) |
| A key, or keys one after the other (`g i`), that does something anywhere on the page | `useHotkey` (never a `keydown` listener of one's own), and a button for it too |
| A row of buttons, one Tab stop, the arrows between them | `useRovingFocus` on a `role="toolbar"` |
| Put things in order by dragging them, in a list or a grid of tiles | `useSortable`, with a `.sort-handle` on each |
| How a key is written on this device: `Ctrl+K`, `⌘K` | `hotkeyLabel` |
| A few controls against a button | `RPopover` |
| More about a name or a link, under the pointer | `RHoverCard` |
| A task that needs focus | `RDialog` |
| A picture or an editor over the whole window | `RDialog` with `size="full"` |
| The detail of a row, with the list still in use | `.side-pane` after the list |
| The detail of a thing, over the page | `RDialog` with `placement="right"` |
| A count, a total, an average | `.stat` on a `.panel` |
| The row of a table that is chosen or open | `is-selected` on the `<tr>` |
| A table in a box that scrolls | `.table.table--sticky` |
| A popover or a menu, on a phone | `RDialog` with `placement="bottom"` |
| Take files from the desktop | `RDropzone` |
| An API key, a token, a password of a service | `RSecretField` (never an `<input type="password">`) |
| A code of a known length, from a phone or another device | `RPinField` |
| A colour | `RColorField`; one of a few fixed ones, buttons with a `.swatch` |
| A rating | `RRating` |
| Name a control under the pointer | `v-tooltip` (never a `title`); `RButton` does it from its `label` |
| Who a row is about | `RAvatar`, or an `.avatar` with letters; several, `.avatar-group` |
| How long ago | `RTime` |
| The facts of one thing, a name and a value each | `.data-list` |
| A long text, cut to a few lines | `RClamp` |
| A text to copy: an address, a command | `.copy-field` |
| Order a hand-written table by a column | `<button class="table__sort">` in a `<th aria-sort>` |
| What to do with the selected rows | `.selection-bar` |
| A line of text asked for: a new name | `prompt` of `useConfirm` (never `window.prompt`) |
| Edits that would be lost on the way out | `useUnsavedGuard` |
| A yes/no before something destructive | `useConfirm` (never `window.confirm`, never a hand-built dialog) |
| Say that something happened | `useToast` (never `alert`) |
| A part shown when asked for | `<details class="disclosure">` |
| A part that another control shows and hides | `.fold` with `is-open` |
| A text area that grows with its text | `<textarea class="input" rows="1">` with `useAutosize` |
| Nothing to show yet | `.empty-state`; while loading, `.skeleton` |
| How far a piece of work has got | `.progress`, or `.progress-ring` in the room of an icon; with no known end, `.spinner` |
| Things nested in things, opened a level at a time | `RTree` |
| Where one is in a tree of folders, and the way back up | `.breadcrumb` |
| Where one is in a task of several steps | `.steps` |
| Where one is in a long page | `useScrollSpy` |
| What happened to a thing, in order | `.timeline` |
| A state at a glance, beside its word | `.dot` |
| How many are waiting | `.badge`; on the corner of a button, in an `.indicator` |
| Figures compared down columns | `.table`; with a current row, rows to select or rows that open, `RTable` |
| Thousands of rows in a table or a tree | `virtual` on `RTable` or `RTree` |
| A long conversation or log, opened at once | `useProgressiveFill` (a turn at a time) or `useLazyMount` (groups of rows), with `.offscreen` on each block |
| A conversation too long even for that, drawn by a virtualizer | `.chat__scroll--virtual`, `useListCursor` for the keys, `useStickToBottom` with the virtualizer's jump as `toEnd` |
| The pages of a long list | `RPagination` |

## Conversations

- The person's message is a filled bubble on the right; the assistant's answer is plain
  running text (`.prose`) with no bubble, no avatar and no name.
- What an agent does is one quiet line per step (`RActivity`). Colour marks only a step
  that failed.
- One reading column, `--chat-width` wide, shared by the messages and the composer.
- The full pattern is in the [recipes](recipes.md#a-conversation).

## Behaviour

- Everything works from the keyboard. The components do this; a hand-written control
  must be a `<button>` or an `<a>`, not a `<div @click>`.
- Focus shows as a 2px outline, only when it came from the keyboard. Do not remove it.
- Motion is 120ms for a change of colour, 160ms for something that appears, with
  `--ease`. Nothing bounces. `prefers-reduced-motion` turns it off.
- Switching between light and dark is instant. No colour fades from one scheme to the
  other, and no transition is added to make it "smooth".
- Hover is a hint, never the only way to reach something: actions revealed on hover
  (`.list-row__actions`) are always shown on touch screens.

## Extending

- A component or class that does not exist here is written in the app, with tokens, in
  the same vocabulary: 32px tall, `--radius-md`, a `--fill` background, no border.
- Give it a name of its own. Do not add a variant or a part to a block of this library
  (`.btn--huge`, `.list-row__cover`): the block then stops being what these docs say it
  is. `roku check` reports it.
- Do not restyle a class of this library from the app. To change how the whole app
  looks, redefine tokens ([theming](theming.md)).
- A utility written on an element (`resize-none`, `w-full`, `mt-6`) wins over a class
  without `!`: the classes are in the cascade layer `roku`, the utilities outside it
  ([setup](setup.md#the-cascade-layer)). If a utility loses to a class, the styles are
  loaded in the wrong way; fix that instead of writing `!` or `!important`.
