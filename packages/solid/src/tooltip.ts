import type { Tooltip } from "@roku-ui/core";
import type { Accessor } from "solid-js";
import { attachTooltip } from "@roku-ui/core";
import { createEffect, onCleanup } from "solid-js";

/**
 * A ref for a control: `<button ref={tooltip(() => 'Refresh')}>` shows a small
 * label by it when the pointer rests on it or the keyboard reaches it, in place
 * of the browser's own `title`. An empty text shows nothing. It names nothing
 * for a screen reader when the text repeats the control's `aria-label`; <Button>
 * already uses it for its `label`.
 */
export function tooltip(text: Accessor<string | null | undefined>): (el: HTMLElement) => void {
  let attached: Tooltip | undefined;
  createEffect(text, (value) => attached?.update(value));
  onCleanup(() => attached?.destroy());
  return (el) => {
    attached = attachTooltip(el);
  };
}
