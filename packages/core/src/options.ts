// What the lists of <RSelect>, <RCombobox>, <RMultiSelect> and <RCommand> share.

/**
 * Where the groups of a list start. For each option: the index of the first
 * option of its group, which is the one the heading stands over, or -1 for an
 * option in no group. A group is a run of neighbours naming the same one.
 */
export function groupStarts(options: readonly { group?: string }[]): number[] {
  const starts: number[] = [];
  for (const [index, option] of options.entries()) {
    if (option.group) {
      starts.push(option.group === options[index - 1]?.group ? starts[index - 1]! : index);
    } else {
      starts.push(-1);
    }
  }
  return starts;
}

/** The options a filter field leaves: those whose label, group or keywords contain what is typed. The name of a group finds everything under it. */
export function filterOptions<
  O extends { label: string; group?: string; keywords?: readonly string[] },
>(options: readonly O[], query: string): readonly O[] {
  const words = query.trim().toLowerCase();
  return words
    ? options.filter((option) =>
        [option.label, option.group ?? "", ...(option.keywords ?? [])].some((text) =>
          text.toLowerCase().includes(words),
        ),
      )
    : options;
}

/** The next index of `count` that `disabled` lets be chosen from `from`, going by `step` and round the ends; -1 when there is none. */
export function nextWhere(
  count: number,
  disabled: (index: number) => boolean,
  from: number,
  step: 1 | -1,
): number {
  for (let tries = 0, index = from; tries < count; tries++) {
    index = (index + step + count) % count;
    if (!disabled(index)) {
      return index;
    }
  }
  return -1;
}

/** The next option that can be chosen from `from`, going by `step` and round the ends; -1 when there is none. */
export function nextEnabled(
  options: readonly { disabled?: boolean }[],
  from: number,
  step: 1 | -1,
): number {
  return nextWhere(options.length, (index) => Boolean(options[index]?.disabled), from, step);
}

/** Scroll the option with this id into view, and the heading of its group with it when it is the first under one. */
export function revealOption(id: string, block: ScrollLogicalPosition = "nearest"): void {
  const option = document.querySelector(`#${CSS.escape(id)}`);
  const before = option?.previousElementSibling;
  if (block === "nearest" && before?.matches(".menu__group, .command__group")) {
    before.scrollIntoView?.({ block });
  }
  option?.scrollIntoView?.({ block });
}

/**
 * The font of the control a list belongs to, as the variable the labels of the
 * list read in. The list is drawn in the body, where it inherits nothing from
 * the control: without this a monospace field would offer its values in the
 * body font.
 */
export function controlFont(
  root: HTMLElement | null | undefined,
): Record<string, string> | undefined {
  const control = root?.querySelector("input, button");
  const font = control ? getComputedStyle(control).fontFamily : "";
  return font ? { "--menu-font": font } : undefined;
}
