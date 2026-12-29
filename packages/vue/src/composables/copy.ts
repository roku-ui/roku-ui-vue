import { createCopier } from "@roku-ui/core";
import { onScopeDispose } from "vue";
import { useStore } from "../utils/store";

export interface CopyOptions {
  /** Milliseconds `copied` stays true. Defaults to 1500. */
  duration?: number;
}

/**
 * Copies text to the clipboard and says so for a moment, so a button can show
 * a tick. `<RButton copy>` is this with a button around it; use the composable
 * for a row or a menu item that copies.
 */
export function useCopy(options: CopyOptions = {}) {
  const copier = createCopier(options.duration);
  const copied = useStore(copier.copied);
  const { copy } = copier;
  onScopeDispose(copier.destroy);

  return {
    /** True for a moment after a copy went through. */
    copied,
    /** Copy the text. Resolves to false when the browser refused. */
    copy,
  };
}
