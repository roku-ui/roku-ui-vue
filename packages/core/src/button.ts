// What a button looks like for its props: the same classes, name and icon in
// every framework.

export interface ButtonLook<Icon> {
  /** `primary` is the main action of a view, one per view. `secondary` is a quiet filled button, `ghost` has no fill until hovered, `danger` destroys something. Left out: `secondary` with text, `ghost` for an icon alone. */
  variant?: "secondary" | "primary" | "ghost" | "danger";
  /** `sm` inside a row or beside small text, `lg` for a main control. */
  size?: "sm" | "md" | "lg";
  /** An icon: a class, e.g. `i-jannchie-play`, or a component. Before the text; without text it is the whole button. */
  icon?: Icon;
  /** What the button does, in the user's language: its accessible name and tooltip. Required when there is no text. */
  label?: string;
  /** The press copies this text, and the icon turns to a tick for a moment. A function is called at the press, for text that is costly to build. */
  copy?: string | (() => string);
  /** Said in place of `label` for a moment after copying: "Copied". */
  copiedLabel?: string;
  /** A circle instead of a rounded square, for an icon alone. */
  round?: boolean;
  /** Fills the row, for a button with text. */
  wide?: boolean;
}

export interface ButtonView<Icon> {
  /** The classes, separated by spaces. */
  className: string;
  /** The accessible name and the tooltip. */
  name: string | undefined;
  glyph: Icon | string | undefined;
}

/** `iconOnly` when it was given no text, `copied` for the moment after a copy. */
export function buttonView<Icon>(
  look: ButtonLook<Icon>,
  iconOnly: boolean,
  copied: boolean,
): ButtonView<Icon> {
  const { variant, size, icon } = look;
  const block = iconOnly ? "icon-btn" : "btn";
  // An icon alone is a ghost by itself, a button with text is filled by itself.
  const plain = iconOnly ? "ghost" : "secondary";
  const modifiers = [
    variant && variant !== plain && (variant === "secondary" ? "filled" : variant),
    size !== "md" && size,
    iconOnly ? look.round && "round" : look.wide && "wide",
  ];
  return {
    className: [
      block,
      ...modifiers.filter(Boolean).map((modifier) => `${block}--${modifier}`),
    ].join(" "),
    name: copied && look.copiedLabel ? look.copiedLabel : look.label,
    glyph: look.copy === undefined ? icon : copied ? "ri ri-check" : (icon ?? "ri ri-copy"),
  };
}

/** The text a press copies. */
export function copyText(copy: string | (() => string)): string {
  return typeof copy === "function" ? copy() : copy;
}

/** What is wrong with the props, to be said once in development. `component` is what the framework calls it. */
export function buttonProblems(
  component: string,
  look: ButtonLook<unknown>,
  iconOnly: boolean,
): string[] {
  return iconOnly && !look.label
    ? [`<${component}> with no text needs a \`label\`: nothing else names it.`]
    : [];
}
