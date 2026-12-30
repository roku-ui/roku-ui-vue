import type { JSX } from "@solidjs/web";

/** Calls a listener given as a prop: a function, or Solid's pair of one and its data. */
export function listen<T, E extends Event>(
  handler: JSX.EventHandlerUnion<T, E> | undefined,
  event: E & { currentTarget: T; target: Element },
): void {
  if (typeof handler === "function") {
    (handler as (event: E) => void)(event);
  } else if (Array.isArray(handler)) {
    handler[0](handler[1], event);
  }
}
