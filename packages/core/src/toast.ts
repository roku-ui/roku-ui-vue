import type { Store } from "./store";
import { createStore } from "./store";

export type ToastTone = "neutral" | "success" | "warning" | "danger";

export interface ToastAction {
  label: string;
  onSelect: () => void;
}

export interface ToastOptions<Icon = string> {
  message: string;
  /** A second line under the message: which file, why. */
  description?: string;
  /** An icon: a class, e.g. `i-jannchie-check`, or a component. */
  icon?: Icon;
  tone?: ToastTone;
  /** Work is under way: a spinner in place of the icon, and it stays until it is dismissed or replaced by a toast with its `key`. */
  loading?: boolean;
  /** Toasts with the same key replace each other instead of stacking (a volume level, a save state). */
  key?: string;
  /** Milliseconds before it leaves. Defaults to 1800, or 6000 with an action or a description. `Infinity` keeps it until it is dismissed. It waits while the pointer or the focus is on it. */
  duration?: number;
  /** One thing to do about the message: undo, open. */
  action?: ToastAction;
}

export interface Toast<Icon = string> {
  id: number;
  key: string;
  message: string;
  tone: ToastTone;
  duration: number;
  description?: string;
  loading: boolean;
  icon?: Icon;
  action?: ToastAction;
}

export interface Toaster<Icon = string> {
  /** The toasts showing now, oldest first. */
  toasts: Store<Toast<Icon>[]>;
  /** Show a toast. Returns its id. */
  show: (options: ToastOptions<Icon> | string) => number;
  /** Remove a toast now, by the id `show` returned. */
  dismiss: (id: number) => void;
  /** Keep the toasts from leaving while one is read, by its id. `by` says what holds it, where more than one thing can: the pointer, the focus. */
  hold: (id: number, by?: string) => void;
  /** Undo `hold`, for the same `by`. */
  release: (id: number, by?: string) => void;
  /** Undo every `hold`: for when the host goes away, with no pointer or focus leaving a toast. */
  releaseAll: () => void;
}

const maxToasts = 3;
const defaultDuration = 1800;
const longDuration = 6000;

/** The toasts of an app: a framework package makes one, for the whole page. */
export function createToaster<Icon = string>(): Toaster<Icon> {
  const toasts = createStore<Toast<Icon>[]>([]);
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  /** The toast under the pointer and the one with the focus: none leaves meanwhile. */
  const holds = new Map<string, number>();
  let nextId = 1;

  function isShowing(id: number): boolean {
    return toasts.get().some((toast) => toast.id === id);
  }

  function dismiss(id: number): void {
    clearTimeout(timers.get(id));
    timers.delete(id);
    toasts.set(toasts.get().filter((toast) => toast.id !== id));
    // It goes without the pointer leaving it.
    for (const [by, held] of holds) {
      if (held === id) {
        release(id, by);
      }
    }
  }

  function schedule(toast: Toast<Icon>): void {
    clearTimeout(timers.get(toast.id));
    timers.delete(toast.id);
    if (holds.size === 0 && Number.isFinite(toast.duration)) {
      timers.set(toast.id, setTimeout(dismiss, toast.duration, toast.id));
    }
  }

  /** Keep every toast while this one is being read. */
  function hold(id: number, by = ""): void {
    // One on its way out still meets the pointer, and may never see it leave.
    if (!isShowing(id)) {
      return;
    }
    holds.set(by, id);
    for (const timer of timers.values()) {
      clearTimeout(timer);
    }
    timers.clear();
  }

  /** Let them go again, each after its whole time, once nothing holds one. */
  function resume(): void {
    if (holds.size === 0) {
      for (const toast of toasts.get()) {
        schedule(toast);
      }
    }
  }

  function release(id: number, by = ""): void {
    if (holds.get(by) === id) {
      holds.delete(by);
      resume();
    }
  }

  function releaseAll(): void {
    if (holds.size > 0) {
      holds.clear();
      resume();
    }
  }

  function show(options: ToastOptions<Icon> | string): number {
    const input: ToastOptions<Icon> = typeof options === "string" ? { message: options } : options;
    const key = input.key ?? `toast-${nextId}`;
    const current = toasts.get().find((toast) => toast.key === key);
    const id = current?.id ?? nextId++;
    const { action } = input;
    let acted = false;
    const toast: Toast<Icon> = {
      id,
      key,
      message: input.message,
      description: input.description,
      loading: input.loading ?? false,
      icon: input.icon,
      tone: input.tone ?? "neutral",
      duration:
        input.duration ??
        (input.loading
          ? Infinity
          : input.action || input.description
            ? longDuration
            : defaultDuration),
      action: action && {
        label: action.label,
        // Its button can be pressed again while the toast leaves.
        onSelect() {
          if (!acted) {
            acted = true;
            action.onSelect();
          }
        },
      },
    };

    if (current) {
      toasts.set(toasts.get().map((item) => (item.id === toast.id ? toast : item)));
    } else {
      const next = [...toasts.get(), toast];
      for (const dropped of next.slice(0, Math.max(0, next.length - maxToasts))) {
        dismiss(dropped.id);
      }
      toasts.set(next.slice(-maxToasts));
    }
    schedule(toast);
    return toast.id;
  }

  return { toasts, show, dismiss, hold, release, releaseAll };
}

/** The classes of a toast, separated by spaces. */
export function toastClass(toast: Toast<unknown>): string {
  return [
    "toast",
    toast.description && "toast--tall",
    toast.tone !== "neutral" && `toast--${toast.tone}`,
  ]
    .filter(Boolean)
    .join(" ");
}
