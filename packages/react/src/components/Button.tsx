// The button: text, an icon and text, or an icon alone. One component for all
// three, so they share their variants, sizes and states.
//
// Without text it is a square holding the icon, and `label` is what names it:
// for a screen reader, and as its tooltip. Give `copy` and the press copies that
// text and shows a tick for a moment. `loading` puts a spinner in place of the
// icon and stops the press.
// Renders .btn, or .icon-btn when there is no text (components.css). A link
// that looks like a button is not this: write `<a className="btn">`.
import type { ButtonLook } from "@roku-ui/core";
import type { ComponentPropsWithRef, MouseEvent, ReactNode } from "react";
import type { IconSource } from "../utils/icon";
import { buttonProblems, buttonView, copyText, createCopier } from "@roku-ui/core";
import { Children, useEffect } from "react";
import { useTooltip } from "../tooltip";
import { useMergedRef, useOnce, useStore } from "../utils/hooks";
import { cx, IconGlyph } from "../utils/icon";
import { useProblems } from "../utils/problems";

export interface ButtonProps
  extends
    ButtonLook<IconSource>,
    Omit<ComponentPropsWithRef<"button">, keyof ButtonLook<IconSource>> {
  /** Work started by the press is under way: a spinner takes the place of the icon and it cannot be pressed. */
  loading?: boolean;
  /** Makes it a toggle: pass its on/off state. Leave out for a plain button. */
  pressed?: boolean;
  /** The text. Left out, the button is the icon alone and needs a `label`. */
  children?: ReactNode;
  /** After a press that copies: whether the text reached the clipboard. */
  onCopied?: (ok: boolean) => void;
}

export function Button({
  variant,
  size,
  icon,
  label,
  copy,
  copiedLabel,
  round,
  wide,
  loading,
  pressed,
  disabled,
  type = "button",
  children,
  className,
  ref,
  onClick,
  onCopied,
  ...rest
}: ButtonProps) {
  const look = { variant, size, icon, label, copy, copiedLabel, round, wide };
  const copier = useOnce(createCopier);
  useEffect(() => copier.destroy, [copier]);

  const iconOnly = Children.toArray(children).length === 0;
  const view = buttonView(look, iconOnly, useStore(copier.copied));
  const merged = useMergedRef(ref, useTooltip(view.name));
  useProblems(() => buttonProblems("Button", look, iconOnly));

  async function press(event: MouseEvent<HTMLButtonElement>): Promise<void> {
    onClick?.(event);
    if (copy !== undefined) {
      const ok = await copier.copy(copyText(copy));
      onCopied?.(ok);
    }
  }

  return (
    <button
      aria-label={view.name}
      {...rest}
      ref={merged}
      type={type}
      className={cx(view.className, className)}
      aria-pressed={pressed}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      onClick={press}
    >
      {loading ? (
        <span className="spinner" aria-hidden="true" />
      ) : (
        view.glyph && <IconGlyph icon={view.glyph} />
      )}
      {children}
    </button>
  );
}
