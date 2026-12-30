// Renders the toasts shown through `toaster`. Mount it once, near the root of
// the app. Renders .toast-host and .toast (components.css).
import type { Toast } from "../toaster";
import { toastClass } from "@roku-ui/core";
import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { toaster } from "../toaster";
import { usePresence, useStore } from "../utils/hooks";
import { cx, IconGlyph } from "../utils/icon";

export interface ToastHostProps {
  /** Which edge of the window the toasts appear at. */
  position?: "top" | "bottom";
}

function nothing(): void {}
const never = (): (() => void) => nothing;
const idOf = (toast: Toast): number => toast.id;

export function ToastHost({ position = "top" }: ToastHostProps) {
  const { shown, attach } = usePresence("toast", useStore(toaster.toasts), idOf);
  useEffect(() => toaster.releaseAll, []);
  // A server has no body to put it in; it comes with the first render after hydration.
  const inPage = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  if (!inPage) {
    return null;
  }
  return createPortal(
    <div
      className={cx("toast-host", position === "bottom" && "toast-host--bottom")}
      role="status"
      aria-live="polite"
      aria-atomic="false"
    >
      {shown.map(({ key, item: toast }) => (
        <div
          key={key}
          ref={(el) => attach(key, el)}
          className={toastClass(toast)}
          role={toast.tone === "danger" ? "alert" : undefined}
          onClick={() => toaster.dismiss(toast.id)}
          onPointerEnter={() => toaster.hold(toast.id, "pointer")}
          onPointerLeave={() => toaster.release(toast.id, "pointer")}
          onFocus={() => toaster.hold(toast.id, "focus")}
          onBlur={() => toaster.release(toast.id, "focus")}
        >
          {toast.loading ? (
            <span className="spinner" aria-hidden="true" />
          ) : (
            toast.icon && <IconGlyph icon={toast.icon} className="toast__icon" />
          )}
          <span className="toast__text">
            <span className="toast__message">{toast.message}</span>
            {toast.description && <span className="toast__description">{toast.description}</span>}
          </span>
          {toast.action && (
            <button
              type="button"
              className="toast__action"
              onClick={(event) => {
                event.stopPropagation();
                toast.action!.onSelect();
                toaster.dismiss(toast.id);
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      ))}
    </div>,
    document.body,
  );
}
