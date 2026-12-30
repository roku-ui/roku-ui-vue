// Whether an element takes typed text, so the keys belong to it: a shortcut
// stays out of its way, and the arrows move its caret.

/** Input types that take no text: a press or a choice. */
const pressed = /^(?:button|checkbox|color|file|image|radio|range|reset|submit)$/;

export function takesText(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element?.closest) {
    return false;
  }
  if (
    element.isContentEditable ||
    element.closest('textarea, [contenteditable]:not([contenteditable="false"])')
  ) {
    return true;
  }
  return element.tagName === "INPUT" && !pressed.test((element as HTMLInputElement).type);
}
