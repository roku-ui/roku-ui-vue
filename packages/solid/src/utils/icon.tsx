import type { Component } from "solid-js";
import { dynamic } from "@solidjs/web";
import { Show } from "solid-js";

/**
 * An icon given to a component: a class name (`i-jannchie-list`), or a
 * component that draws an `<svg>`, for an icon set that is imported and not
 * written as classes.
 */
export type IconSource = string | Component;

/** Draws an `IconSource`. Decorative: what it stands for is said by the text or the label beside it. */
export function IconGlyph(props: { icon: IconSource; class?: string }) {
  const Drawn = dynamic(() => (typeof props.icon === "string" ? undefined : props.icon));
  return (
    <Show
      when={typeof props.icon === "string"}
      fallback={
        <span class={["glyph", props.class]} aria-hidden="true">
          <Drawn />
        </span>
      }
    >
      <span class={[props.icon as string, props.class]} aria-hidden="true" />
    </Show>
  );
}
