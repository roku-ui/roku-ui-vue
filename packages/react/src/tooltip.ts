import type { Tooltip } from "@roku-ui/core";
import type { RefCallback } from "react";
import { attachTooltip } from "@roku-ui/core";
import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * A ref for a control: `<button ref={useTooltip('Refresh')}>` shows a small
 * label by it when the pointer rests on it or the keyboard reaches it, in place
 * of the browser's own `title`. An empty text shows nothing. It names nothing
 * for a screen reader when the text repeats the control's `aria-label`; <Button>
 * already uses it for its `label`.
 */
export function useTooltip(text: string | null | undefined): RefCallback<HTMLElement> {
  const tooltip = useRef<Tooltip>(undefined);
  const latest = useRef(text);
  useLayoutEffect(() => {
    latest.current = text;
    tooltip.current?.update(text);
  }, [text]);
  return useCallback((el: HTMLElement) => {
    const attached = attachTooltip(el, latest.current);
    tooltip.current = attached;
    return () => {
      attached.destroy();
      tooltip.current = undefined;
    };
  }, []);
}
