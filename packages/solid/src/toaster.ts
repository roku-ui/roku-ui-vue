import type {
  Toast as CoreToast,
  Toaster as CoreToaster,
  ToastOptions as CoreToastOptions,
} from "@roku-ui/core";
import type { IconSource } from "./utils/icon";
import { createToaster } from "@roku-ui/core";

export type { ToastAction, ToastTone } from "@roku-ui/core";
export type Toast = CoreToast<IconSource>;
export type ToastOptions = CoreToastOptions<IconSource>;

/**
 * Short messages that leave by themselves. Callable anywhere, not only in a
 * component: `toaster.show('Saved')`. Mount one <ToastHost /> in the app to
 * render them. At most three show at once.
 */
export const toaster: CoreToaster<IconSource> = /* @__PURE__ */ createToaster<IconSource>();
