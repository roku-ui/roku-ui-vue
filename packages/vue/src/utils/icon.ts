// How a component takes an icon, and draws it.
import type { Component, FunctionalComponent } from "vue";
import { h, toRaw } from "vue";

/**
 * An icon given to a component: a class name (`i-jannchie-list`), or a Vue
 * component that draws an `<svg>`, for an icon set that is imported and not
 * written as classes.
 */
export type IconSource = string | Component;

/** Draws an `IconSource`. Decorative: what it stands for is said by the text or the label beside it. */
export const IconGlyph: FunctionalComponent<{ icon: IconSource }> = ({ icon }) =>
  typeof icon === "string"
    ? h("span", { class: icon, "aria-hidden": "true" })
    : // An option list is often reactive, and a component must not be.
      h("span", { class: "glyph", "aria-hidden": "true" }, h(toRaw(icon) as Component));

IconGlyph.props = ["icon"];
