import type { Toast as CoreToast, ToastOptions as CoreToastOptions } from "@roku-ui/core";
import type { IconSource } from "../utils/icon";
import { createToaster } from "@roku-ui/core";
import { shallowRef } from "vue";

export type { ToastAction, ToastTone } from "@roku-ui/core";
export type ToastOptions = CoreToastOptions<IconSource>;
export type Toast = CoreToast<IconSource>;

const toaster = createToaster<IconSource>();
const { dismiss, hold, release, releaseAll, show } = toaster;
const toasts = shallowRef<Toast[]>([]);
toaster.toasts.subscribe(() => {
  toasts.value = toaster.toasts.get();
});

/**
 * Short messages that leave by themselves. Callable anywhere, not only in
 * setup: `useToast().show('Saved')`. Mount one <RToastHost /> in the app to
 * render them. At most three show at once.
 */
export function useToast() {
  return {
    /** Remove a toast now, by the id `show` returned. */
    dismiss,
    /** Keep the toasts from leaving while one is read, by its id. <RToastHost> does this for the pointer and the focus. */
    hold,
    /** Undo `hold`. */
    release,
    /** Undo every `hold`. <RToastHost> does this when it goes away. */
    releaseAll,
    /** Show a toast. Returns its id. */
    show,
    /** The toasts showing now, oldest first. */
    toasts,
  };
}
