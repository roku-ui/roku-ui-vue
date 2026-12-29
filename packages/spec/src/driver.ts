import type { Toaster } from "@roku-ui/core";

export type ComponentName = "Button" | "Select" | "Slider" | "ToastHost";

/**
 * Props under the names React and Solid use: `value` with `onValueChange` for a
 * `v-model`, `onValueCommit` for the slider's `change`, `on…` for an event. A
 * driver translates them where its framework says it otherwise.
 */
export type Props = Record<string, unknown>;

export interface View {
  /** Change props, from the parent. */
  set: (props: Props) => void;
  unmount: () => void;
}

/** What a framework package hands over to be tested. */
export interface Driver {
  /** Draw a component in `root`, under a parent that can change its props. `text` is what is written in it. */
  mount: (root: HTMLElement, component: ComponentName, props: Props, text?: string) => View;
  /** Do something, and wait until all that followed from it is drawn. */
  act: (run: () => void) => Promise<void>;
  toaster: Pick<Toaster, "show" | "dismiss">;
  hasOpenLayer: () => boolean;
}
