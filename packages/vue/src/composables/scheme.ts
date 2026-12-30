import type { Ref } from "vue";
import { ref, watch } from "vue";

export type SchemeMode = "system" | "light" | "dark";
export type Scheme = "light" | "dark";

export interface SchemeOptions {
  /** localStorage key the choice is kept under. Defaults to `roku:scheme`. */
  storageKey?: string;
}

export interface SchemeState {
  /** What the user chose. Assign to change it; `system` follows the device. */
  mode: Ref<SchemeMode>;
  /** What is showing now. */
  scheme: Ref<Scheme>;
  /** system -> light -> dark -> system */
  cycle: () => void;
}

let state: SchemeState | undefined;

function read(key: string): SchemeMode {
  try {
    const value = localStorage.getItem(key);
    if (value === "light" || value === "dark") {
      return value;
    }
  } catch {
    // No storage (private mode): follow the device.
  }
  return "system";
}

/**
 * Light and dark. The scheme is the `data-scheme` attribute of <html>, which
 * tokens.css reads; this keeps it in step with the user's choice and with the
 * device. One state for the whole app: the first call decides `storageKey`.
 * The change is instant: colours do not fade from one scheme to the other.
 *
 * To avoid a flash of the wrong scheme before the app starts, put
 * `schemeScript()` in an inline script in index.html.
 */
export function useScheme(options: SchemeOptions = {}): SchemeState {
  if (state) {
    return state;
  }
  const key = options.storageKey ?? "roku:scheme";
  const canRun = globalThis.window !== undefined;
  const media = canRun ? globalThis.matchMedia("(prefers-color-scheme: dark)") : undefined;
  const mode = ref<SchemeMode>(canRun ? read(key) : "system");
  const scheme = ref<Scheme>("dark");

  function apply(): void {
    const dark = mode.value === "dark" || (mode.value === "system" && (media?.matches ?? true));
    scheme.value = dark ? "dark" : "light";
    if (!canRun) {
      return;
    }
    const root = document.documentElement;
    if (root.dataset.scheme === scheme.value) {
      return;
    }
    // The scheme changes in one step. Every control has a colour transition
    // for hover and press; left on, they would all fade from one scheme to
    // the other. base.css turns transitions off while this attribute is set.
    root.dataset.schemeSwitching = "";
    root.dataset.scheme = scheme.value;
    // Reading a computed style makes the browser take the new colours now,
    // while transitions are off, so nothing is left to animate afterwards.
    void getComputedStyle(root).color;
    delete root.dataset.schemeSwitching;
  }

  watch(mode, (value) => {
    try {
      if (value === "system") {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, value);
      }
    } catch {
      // As above.
    }
    apply();
  });
  media?.addEventListener("change", apply);
  apply();

  state = {
    mode,
    scheme,
    cycle() {
      mode.value = mode.value === "system" ? "light" : mode.value === "light" ? "dark" : "system";
    },
  };
  return state;
}

/**
 * The body of an inline script for index.html that sets `data-scheme` before
 * the first paint, from the same storage key `useScheme` uses:
 * `<script>${schemeScript()}</script>`.
 */
export function schemeScript(options: SchemeOptions = {}): string {
  const key = JSON.stringify(options.storageKey ?? "roku:scheme");
  return (
    `(function(){var m;try{m=localStorage.getItem(${key})}catch(e){}` +
    `var d=m==='dark'||(m!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);` +
    `document.documentElement.dataset.scheme=d?'dark':'light'})()`
  );
}
