import type { MaybeRefOrGetter } from "vue";
import { createCompositionGuard } from "@roku-ui/core";
import { onScopeDispose, toValue } from "vue";
import { takesText } from "../utils/fields";
import { hasOpenLayer } from "./layers";

export interface HotkeyOptions {
  /** Whether it listens now: a getter or a ref. Defaults to always. */
  when?: MaybeRefOrGetter<boolean>;
  /** It also works while a field is being typed in. A key with Ctrl, ⌘ or Alt always does. */
  inFields?: boolean;
  /** It also works while a dialog, menu or popover is open. */
  inLayers?: boolean;
}

/** A key written as `mod+shift+k`: what has to be held, and the key. */
interface Combo {
  key: string;
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  /** Undefined where Shift is part of the character: `?` is Shift and `/`. */
  shift: boolean | undefined;
}

/** How long a sequence such as `g i` waits for its next key, in milliseconds. */
const sequenceWait = 1000;

/** Keys that are only held, never a step of a sequence by themselves. */
const holders = new Set(["Shift", "Control", "Alt", "Meta", "CapsLock", "AltGraph"]);

const apple =
  typeof navigator !== "undefined" &&
  /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);

const names: Record<string, string> = {
  esc: "escape",
  space: " ",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
  del: "delete",
  plus: "+",
};

function parse(text: string): Combo {
  const parts = text.toLowerCase().split("+");
  // `mod++` and `+` name the plus key.
  const last = parts.at(-1) === "" ? "+" : parts.at(-1)!;
  const held = new Set(parts.slice(0, parts.at(-1) === "" ? -2 : -1));
  const key = names[last] ?? last;
  // A letter, a figure or a named key is the same key with Shift or without: Shift then has to be said.
  const plain = key.length > 1 || /[a-z0-9]/.test(key);
  return {
    key,
    mod: held.has("mod"),
    ctrl: held.has("ctrl"),
    meta: held.has("meta") || held.has("cmd"),
    alt: held.has("alt") || held.has("option"),
    shift: held.has("shift") || (plain ? false : undefined),
  };
}

/** The key pressed, as a combo names it: the letter under the finger, whatever Alt or the layout made of it. */
function pressed(event: KeyboardEvent): string {
  const code = event.code.match(/^(?:Key([A-Z])|Digit(\d))$/);
  if (code && (event.altKey || event.key.length !== 1 || event.key.charCodeAt(0) > 0x7e)) {
    return (code[1] ?? code[2]!).toLowerCase();
  }
  return event.key.toLowerCase();
}

/** Which of Ctrl and ⌘ a combo holds here: `mod` is one or the other. */
function commandOf(combo: Combo): { ctrl: boolean; meta: boolean } {
  return { ctrl: combo.ctrl || (combo.mod && !apple), meta: combo.meta || (combo.mod && apple) };
}

function matches(combo: Combo, event: KeyboardEvent): boolean {
  const { ctrl, meta } = commandOf(combo);
  return (
    pressed(event) === combo.key &&
    event.ctrlKey === ctrl &&
    event.metaKey === meta &&
    event.altKey === combo.alt &&
    (combo.shift === undefined || event.shiftKey === combo.shift)
  );
}

/** A field typed in, or a select, which takes letters to find an option. */
function typingIn(target: EventTarget | null): boolean {
  return takesText(target) || Boolean((target as Element | null)?.closest?.("select"));
}

const keyNames: Record<string, string> = {
  escape: "Esc",
  " ": "Space",
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
  delete: "Del",
};

/**
 * A key as this device writes it, from what `useHotkey` takes: `mod+k` is
 * `Ctrl+K`, and `⌘K` on a Mac. For the .kbd of a button, the `shortcut` of a menu
 * item. A page drawn on a server cannot know the device, and says Ctrl: draw
 * the key once mounted there.
 */
export function hotkeyLabel(keys: string): string {
  return keys
    .trim()
    .split(/\s+/)
    .map((text) => {
      const combo = parse(text);
      const { ctrl, meta } = commandOf(combo);
      // In the order each system writes them.
      const held = [
        ctrl && (apple ? "⌃" : "Ctrl"),
        combo.alt && (apple ? "⌥" : "Alt"),
        combo.shift && (apple ? "⇧" : "Shift"),
        meta && (apple ? "⌘" : "Meta"),
      ];
      const key = keyNames[combo.key] ?? combo.key.charAt(0).toUpperCase() + combo.key.slice(1);
      return [...held.filter(Boolean), key].join(apple ? "" : "+");
    })
    .join(" ");
}

/**
 * Calls `handler` when a key is pressed anywhere on the page: `mod+k` (Ctrl,
 * or ⌘ on a Mac), `/`, `shift+n`, `?`. Several keys may be given for one
 * action. Keys separated by spaces are a sequence, pressed one after the
 * other within a second: `g i` (go to the inbox), `g g`. Don't also give a
 * sequence's first key an action of its own: both would happen. Out of the way by itself: not while a field is typed in (unless the
 * key holds Ctrl, ⌘ or Alt), not while a dialog, a menu or a popover is open,
 * not while an input method composes a word, and not on a key the page has
 * already taken. The default of a key it handles is prevented. Listens for as
 * long as the component that calls it lives. Give what a key does a button as
 * well: a phone has no keys.
 */
export function useHotkey(
  keys: string | readonly string[],
  handler: (event: KeyboardEvent) => void,
  options: HotkeyOptions = {},
) {
  const sequences = (typeof keys === "string" ? [keys] : keys).map((text) =>
    text.trim().split(/\s+/).map(parse),
  );
  const ime = createCompositionGuard();
  /** How many keys of each sequence have been pressed, and when the last was. */
  const done = sequences.map(() => 0);
  let lastAt = 0;

  function restart(): void {
    done.fill(0);
  }

  /** Move each sequence on by this key: a step further, back to its first key, or to the start. True when one is complete. */
  function advance(event: KeyboardEvent): boolean {
    const now = Date.now();
    const late = now - lastAt > sequenceWait;
    lastAt = now;
    let complete = false;
    for (const [at, sequence] of sequences.entries()) {
      const reached = late ? 0 : done[at]!;
      done[at] =
        reached < sequence.length && matches(sequence[reached]!, event)
          ? reached + 1
          : matches(sequence[0]!, event)
            ? 1
            : 0;
      complete ||= done[at] === sequence.length;
    }
    return complete;
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || ime.composing(event) || toValue(options.when ?? true) === false) {
      return;
    }
    // Most keys start nothing and continue nothing: done with at once.
    if (
      holders.has(event.key) ||
      (!done.some((count) => count > 0) &&
        !sequences.some((sequence) => matches(sequence[0]!, event)))
    ) {
      return;
    }
    const held = event.ctrlKey || event.metaKey || event.altKey;
    if (
      (!options.inFields && !held && typingIn(event.target)) ||
      (!options.inLayers && hasOpenLayer())
    ) {
      // A key typed into a field breaks a sequence.
      restart();
      return;
    }
    if (advance(event)) {
      restart();
      event.preventDefault();
      handler(event);
    }
    // The first keys of a sequence are taken too: `g` scrolls nothing on its way to `g i`.
    else if (done.some((count) => count > 0)) {
      event.preventDefault();
    }
  }

  if (typeof document !== "undefined") {
    document.addEventListener("keydown", onKeydown);
    document.addEventListener("compositionstart", ime.start, true);
    document.addEventListener("compositionend", ime.end, true);
    onScopeDispose(() => {
      document.removeEventListener("keydown", onKeydown);
      document.removeEventListener("compositionstart", ime.start, true);
      document.removeEventListener("compositionend", ime.end, true);
    });
  }
}
