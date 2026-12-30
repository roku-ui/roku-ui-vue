// The button: text, an icon and text, or an icon alone. One component for all
// three, so they share their variants, sizes and states.
//
// Without text it is a square holding the icon, and `label` is what names it:
// for a screen reader, and as its tooltip. Give `copy` and the press copies that
// text and shows a tick for a moment. `loading` puts a spinner in place of the
// icon and stops the press.
// Renders .btn, or .icon-btn when there is no text (components.css). A link
// that looks like a button is not this: write `<a class="btn">`.
import type { ButtonLook } from "@roku-ui/core";
import type { ComponentProps, JSX } from "@solidjs/web";
import type { IconSource } from "../utils/icon";
import { buttonProblems, buttonView, copyText, createCopier } from "@roku-ui/core";
import { children, createMemo, omit, onSettled, Show } from "solid-js";
import { tooltip } from "../tooltip";
import { listen } from "../utils/events";
import { IconGlyph } from "../utils/icon";
import { createProblemWarnings, fromStore } from "../utils/primitives";

export interface ButtonProps
  extends
    ButtonLook<IconSource>,
    Omit<ComponentProps<"button">, keyof ButtonLook<IconSource> | "children"> {
  /** Work started by the press is under way: a spinner takes the place of the icon and it cannot be pressed. */
  loading?: boolean;
  /** Makes it a toggle: pass its on/off state. Leave out for a plain button. */
  pressed?: boolean;
  /** The text. Left out, the button is the icon alone and needs a `label`. */
  children?: JSX.Element;
  /** After a press that copies: whether the text reached the clipboard. */
  onCopied?: (ok: boolean) => void;
}

export function Button(props: ButtonProps) {
  const rest = omit(
    props,
    "variant",
    "size",
    "icon",
    "label",
    "copy",
    "copiedLabel",
    "round",
    "wide",
    "loading",
    "pressed",
    "disabled",
    "type",
    "children",
    "class",
    "ref",
    "onClick",
    "onCopied",
  );
  const copier = createCopier();
  onSettled(() => copier.destroy);
  const copied = fromStore(copier.copied);

  const content = children(() => props.children);
  const iconOnly = () => {
    const drawn = content.toArray();
    return !drawn.some(Boolean);
  };
  const view = createMemo(() => buttonView(props, iconOnly(), copied()));
  const tip = tooltip(() => view().name);
  createProblemWarnings(() => buttonProblems("Button", props, iconOnly()));

  async function press(
    event: MouseEvent & { currentTarget: HTMLButtonElement; target: Element },
  ): Promise<void> {
    listen(props.onClick, event);
    const { copy, onCopied } = props;
    if (copy !== undefined) {
      const ok = await copier.copy(copyText(copy));
      onCopied?.(ok);
    }
  }

  return (
    <button
      aria-label={view().name}
      {...rest}
      ref={[tip, props.ref]}
      type={props.type ?? "button"}
      class={[view().className, props.class]}
      aria-pressed={props.pressed === undefined ? undefined : props.pressed ? "true" : "false"}
      aria-busy={props.loading ? "true" : undefined}
      disabled={Boolean(props.disabled || props.loading)}
      onClick={press}
    >
      <Show
        when={props.loading}
        fallback={<Show when={view().glyph}>{(glyph) => <IconGlyph icon={glyph()} />}</Show>}
      >
        <span class="spinner" aria-hidden="true" />
      </Show>
      {content()}
    </button>
  );
}
