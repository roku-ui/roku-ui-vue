import type { Ref } from "vue";
import { getCurrentInstance, onMounted, onScopeDispose, readonly, ref } from "vue";

/**
 * Whether a CSS media query matches, kept up to date as the window changes:
 * `useMediaQuery('(min-width: 768px)')`. False on the server and, inside a
 * component, until it is mounted, so the first render on the client is the
 * one the server made. To show or hide something, prefer a class that does it
 * in CSS (`.shell__menu`): it is right from the first paint.
 */
export function useMediaQuery(query: string): Readonly<Ref<boolean>> {
  const matches = ref(false);
  if (globalThis.window === undefined || typeof globalThis.matchMedia !== "function") {
    return readonly(matches);
  }
  const media = globalThis.matchMedia(query);
  function update(): void {
    matches.value = media.matches;
  }
  media.addEventListener("change", update);
  onScopeDispose(() => media.removeEventListener("change", update));
  if (getCurrentInstance()) {
    onMounted(update);
  } else {
    update();
  }
  return readonly(matches);
}
