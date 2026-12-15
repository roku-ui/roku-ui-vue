import manifest from '../manifest.json'

export interface NavItem {
  /** The route. */
  to: string
  label: string
  icon?: string
  /** The Markdown file behind the page, relative to docs/. */
  file?: string
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

/** The components by what they are for. A new one has to be put in a group: a test says so. */
const componentGroups: Array<{ label: string, names: string[] }> = [
  { label: 'Actions', names: ['RButton', 'RMenuHost'] },
  { label: 'Choosing', names: ['RSelect', 'RMultiSelect', 'RCombobox', 'RSegmented', 'RSwitch', 'RRating'] },
  { label: 'Entering', names: ['RNumberField', 'RDatePicker', 'RCalendar', 'RColorField', 'RPinField', 'RSecretField', 'RDropzone'] },
  { label: 'Layers and messages', names: ['RDialog', 'RPopover', 'RCommand', 'RConfirmHost', 'RToastHost'] },
  { label: 'Structure', names: ['RSidebar', 'RResizeHandle', 'RTabs', 'RTree'] },
  { label: 'Conversation', names: ['RComposer', 'RActivity'] },
]

/** Components in no group, which the sidebar would not show. */
export const ungrouped: string[] = manifest.components
  .map(component => component.name)
  .filter(name => !componentGroups.some(group => group.names.includes(name)))

export const nav: NavGroup[] = [
  {
    label: 'Start',
    items: [
      { to: '/', label: 'Overview' },
      { to: '/setup', label: 'Setup', file: 'setup.md' },
      { to: '/rules', label: 'Rules', file: 'rules.md' },
      { to: '/recipes', label: 'Recipes', file: 'recipes.md' },
      { to: '/theming', label: 'Theming', file: 'theming.md' },
      { to: '/check', label: 'Checking', file: 'check.md' },
      { to: '/migration', label: 'From 0.x', file: 'migration.md' },
    ],
  },
  {
    label: 'Reference',
    items: [
      { to: '/reference/tokens', label: 'Tokens', file: 'reference/tokens.md' },
      { to: '/reference/classes', label: 'Classes', file: 'reference/classes.md' },
      { to: '/composables', label: 'Composables', file: 'composables.md' },
    ],
  },
  ...componentGroups.map(group => ({
    label: group.label,
    items: group.names.map(name => ({ to: `/components/${name}`, label: name, file: `components/${name}.md` })),
  })),
]

export const pages: NavItem[] = nav.flatMap(group => group.items)

export const version: string = manifest.version
