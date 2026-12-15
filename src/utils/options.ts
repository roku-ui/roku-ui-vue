// What the lists of <RSelect>, <RCombobox>, <RMultiSelect> and <RCommand> share.

/**
 * Where the groups of a list start. For each option: the index of the first
 * option of its group, which is the one the heading stands over, or -1 for an
 * option in no group. A group is a run of neighbours naming the same one.
 */
export function groupStarts(options: readonly { group?: string }[]): number[] {
  const starts: number[] = []
  for (const [index, option] of options.entries()) {
    if (option.group) {
      starts.push(option.group === options[index - 1]?.group ? starts[index - 1]! : index)
    }
    else {
      starts.push(-1)
    }
  }
  return starts
}

/** Scroll the option with this id into view, and the heading of its group with it when it is the first under one. */
export function revealOption(id: string): void {
  const option = document.querySelector(`#${CSS.escape(id)}`)
  const before = option?.previousElementSibling
  if (before?.matches('.menu__group, .command__group')) {
    before.scrollIntoView?.({ block: 'nearest' })
  }
  option?.scrollIntoView?.({ block: 'nearest' })
}

/**
 * The font of the control a list belongs to, as the variable the labels of the
 * list read in. The list is drawn in the body, where it inherits nothing from
 * the control: without this a monospace field would offer its values in the
 * body font.
 */
export function controlFont(root: HTMLElement | undefined): Record<string, string> | undefined {
  const control = root?.querySelector('input, button')
  const font = control ? getComputedStyle(control).fontFamily : ''
  return font ? { '--menu-font': font } : undefined
}
