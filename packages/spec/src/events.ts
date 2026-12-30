// What a person does, as the events a browser sends for it. Apart from the test
// runner, so that bench/ sends the same ones.

/** Press a key. Whether it was taken: what the browser does with it is prevented. */
export function press(target: EventTarget, key: string, init: KeyboardEventInit = {}): boolean {
  return !target.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }),
  );
}

export function point(
  target: EventTarget,
  type: string,
  clientX = 0,
  init: PointerEventInit = {},
): void {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, ...init }),
  );
}

/** Type a text in place of what a field holds. */
export function type(input: HTMLInputElement, text: string): void {
  // Past the setter a framework puts on the element to know what it wrote itself.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}
