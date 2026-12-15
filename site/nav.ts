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
    label: 'Components',
    items: manifest.components.map(component => ({
      to: `/components/${component.name}`,
      label: component.name,
      file: `components/${component.name}.md`,
    })),
  },
  {
    label: 'Reference',
    items: [
      { to: '/reference/tokens', label: 'Tokens', file: 'reference/tokens.md' },
      { to: '/reference/classes', label: 'Classes', file: 'reference/classes.md' },
      { to: '/composables', label: 'Composables', file: 'composables.md' },
    ],
  },
]

export const pages: NavItem[] = nav.flatMap(group => group.items)

export const version: string = manifest.version
