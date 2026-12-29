import type { ComponentType } from "react";

/**
 * An icon given to a component: a class name (`i-jannchie-list`), or a
 * component that draws an `<svg>`, for an icon set that is imported and not
 * written as classes.
 */
export type IconSource = string | ComponentType;

/** Draws an `IconSource`. Decorative: what it stands for is said by the text or the label beside it. */
export function IconGlyph({ icon: Icon, className }: { icon: IconSource; className?: string }) {
  return typeof Icon === "string" ? (
    <span className={cx(Icon, className)} aria-hidden="true" />
  ) : (
    <span className={cx("glyph", className)} aria-hidden="true">
      <Icon />
    </span>
  );
}

/** Class names put together, without the ones that are off. */
export function cx(...names: Array<string | false | undefined>): string {
  return names.filter(Boolean).join(" ");
}
