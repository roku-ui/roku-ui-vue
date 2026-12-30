// Renders the toasts shown through `toaster`. Mount it once, near the root of
// the app. Renders .toast-host and .toast (components.css).
import { toastClass } from "@roku-ui/core";
import { Portal } from "@solidjs/web";
import { For, onSettled, Show } from "solid-js";
import { toaster } from "../toaster";
import { IconGlyph } from "../utils/icon";
import { createPresence, fromStore } from "../utils/primitives";

export interface ToastHostProps {
  /** Which edge of the window the toasts appear at. */
  position?: "top" | "bottom";
}

export function ToastHost(props: ToastHostProps) {
  const { shown, attach } = createPresence("toast", fromStore(toaster.toasts), (toast) => toast.id);
  onSettled(() => toaster.releaseAll);
  return (
    <Portal>
      <div
        class={["toast-host", { "toast-host--bottom": props.position === "bottom" }]}
        role="status"
        aria-live="polite"
        aria-atomic="false"
      >
        <For each={shown()} keyed={(entry) => entry.key}>
          {(entry) => {
            const toast = () => entry().item;
            const id = () => toast().id;
            return (
              <div
                ref={(el) => attach(id(), el)}
                class={toastClass(toast())}
                role={toast().tone === "danger" ? "alert" : undefined}
                onClick={() => toaster.dismiss(id())}
                onPointerEnter={() => toaster.hold(id(), "pointer")}
                onPointerLeave={() => toaster.release(id(), "pointer")}
                onFocusIn={() => toaster.hold(id(), "focus")}
                onFocusOut={() => toaster.release(id(), "focus")}
              >
                <Show
                  when={toast().loading}
                  fallback={
                    <Show when={toast().icon}>
                      {(icon) => <IconGlyph icon={icon()} class="toast__icon" />}
                    </Show>
                  }
                >
                  <span class="spinner" aria-hidden="true" />
                </Show>
                <span class="toast__text">
                  <span class="toast__message">{toast().message}</span>
                  <Show when={toast().description}>
                    <span class="toast__description">{toast().description}</span>
                  </Show>
                </span>
                <Show when={toast().action}>
                  {(action) => (
                    <button
                      type="button"
                      class="toast__action"
                      onClick={(event) => {
                        event.stopPropagation();
                        action().onSelect();
                        toaster.dismiss(id());
                      }}
                    >
                      {action().label}
                    </button>
                  )}
                </Show>
              </div>
            );
          }}
        </For>
      </div>
    </Portal>
  );
}
