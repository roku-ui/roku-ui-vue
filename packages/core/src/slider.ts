import type { KeyPress, PointerPress } from "./events";
import { stepDecimals } from "./numbers";

export type SliderValue = number | [number, number];

/** What a slider gives back: a number for a number, a pair for a pair. */
export type Widened<V extends SliderValue> = V extends number ? number : [number, number];

export interface SliderMark {
  value: number;
  /** Written under the mark; without it the mark is only a tick. */
  label?: string;
}

export interface SliderOptions {
  /** What the amount is, for a screen reader: "Volume", "Price". */
  label: string;
  /** The value at the start of the scale. Defaults to 0. */
  min?: number;
  /** The value at the end of the scale. Defaults to 100. */
  max?: number;
  /** What a value is a multiple of, from `min`; its decimals are how many the value keeps. Defaults to 1. */
  step?: number;
  /** Ticks on the track, with labels under it where they are given: usual values, the default, units. */
  marks?: readonly (number | SliderMark)[];
  /** `log` gives every doubling the same room, for an amount that runs over several orders of magnitude: a population, a file size. `min` must be above 0: the scale is linear otherwise. A value still lands on multiples of `step`. */
  scale?: "linear" | "log";
  /** Where the fill starts, for an amount that goes both ways: 0 on a scale from -10 to 10. It starts at `min` when left out. */
  origin?: number;
  /** The usual value, which a double press, Delete or Backspace puts back: of a range, a pair as well. A drag catches on it. Mark it with `marks`. */
  resetTo?: SliderValue;
  /** The value as it is read out: `(value) => \`${value} %\``. */
  format?: (value: number) => string;
  /** Names the thumb at the start of a range: "Lowest price". Without it, `label` names both. */
  startLabel?: string;
  /** Names the thumb at the end of a range: "Highest price". */
  endLabel?: string;
  /** It cannot be changed now. */
  disabled?: boolean;
}

export interface SliderTick {
  value: number;
  label?: string;
  /** Where it is on the track, as a CSS length. */
  at: string;
}

export interface SliderThumb {
  value: number;
  /** Where it is on the track, as a CSS length. */
  at: string;
  /** How far it may go: not past the other one. */
  min: number;
  max: number;
  label: string;
  /** The value as it is read out. */
  text: string | undefined;
}

export interface SliderView {
  fill: { left: string; right: string };
  ticks: SliderTick[];
  /** The ticks with a label, which is written under the track. */
  labelled: SliderTick[];
  thumbs: SliderThumb[];
}

function clamp(share: number): number {
  return Math.min(1, Math.max(0, share));
}

/** The numbers of a scale: where a value is on the track, and which value is at a place. */
function scaleOf({ min = 0, max = 100, step = 1, scale }: SliderOptions) {
  /** A logarithm needs a scale that starts above 0. */
  const log = scale === "log" && min > 0;
  return {
    min,
    max,
    step,
    log,
    /** Where a value is on the track, from 0 to 1. */
    place(value: number): number {
      const share = log ? Math.log(value / min) / Math.log(max / min) : (value - min) / (max - min);
      return Number.isFinite(share) ? clamp(share) : 0;
    },
    /** The value at a place on the track. */
    valueOf: (share: number): number =>
      log ? min * (max / min) ** share : min + share * (max - min),
    /** The nearest value a step lands on, between the bounds. */
    snap(value: number): number {
      const steps = Math.round((value - min) / step);
      const snapped = Number((min + steps * step).toFixed(stepDecimals(step)));
      return Math.min(max, Math.max(min, snapped));
    },
  };
}

function unpress(event: Event): void {
  (event.currentTarget as Element).removeAttribute("data-pressed");
}

function valuesOf(value: SliderValue): number[] {
  return Array.isArray(value) ? value : [value];
}

/** `resetTo`, where it has the shape of the value. */
function usualOf({ resetTo }: SliderOptions, value: SliderValue): SliderValue | undefined {
  return Array.isArray(resetTo) === Array.isArray(value) ? resetTo : undefined;
}

/** How far thumb `index` may go: not past the other one. */
function boundsOf(
  { min = 0, max = 100 }: SliderOptions,
  value: SliderValue,
  index: number,
): [number, number] {
  if (!Array.isArray(value)) {
    return [min, max];
  }
  return index === 0 ? [min, value[1]] : [value[0], max];
}

/** What to draw for a value. */
export function sliderView(options: SliderOptions, value: SliderValue): SliderView {
  const { min, max, place } = scaleOf(options);
  const percent = (at: number): string => `${place(at) * 100}%`;
  const values = valuesOf(value);
  const range = Array.isArray(value);
  const [from, to] = range
    ? values.map(place)
    : [place(options.origin ?? min), place(values[0]!)].toSorted((a, b) => a - b);
  const ticks = (options.marks ?? [])
    .map((mark) => (typeof mark === "number" ? { value: mark } : mark))
    .filter((mark) => mark.value >= min && mark.value <= max)
    .map((mark): SliderTick => ({ ...mark, at: percent(mark.value) }));
  return {
    fill: { left: `${from! * 100}%`, right: `${100 - to! * 100}%` },
    ticks,
    labelled: ticks.filter((tick) => tick.label),
    thumbs: values.map((at, index) => {
      const [low, high] = boundsOf(options, value, index);
      return {
        value: at,
        at: percent(at),
        min: low,
        max: high,
        label:
          (range ? (index === 0 ? options.startLabel : options.endLabel) : undefined) ??
          options.label,
        text: options.format?.(at),
      };
    }),
  };
}

/** What is wrong with the props, to be said once in development. `component` is what the framework calls it. */
export function sliderProblems(
  component: string,
  options: SliderOptions,
  value: SliderValue,
): string[] {
  const problems: string[] = [];
  if (options.scale === "log" && !scaleOf(options).log) {
    problems.push(
      `<${component} scale="log"> needs a \`min\` above 0: the scale is linear without it.`,
    );
  }
  if (options.resetTo !== undefined && usualOf(options, value) === undefined) {
    problems.push(
      `<${component}> needs a \`resetTo\` of the shape of its value: a number, or a pair for a range.`,
    );
  }
  return problems;
}

export interface SliderSetup {
  /** The props as they are now: read at each event. */
  options: () => SliderOptions;
  /** The value the parent holds, as last rendered. */
  value: () => SliderValue;
  track: () => HTMLElement | null | undefined;
  thumb: (index: number) => HTMLElement | null | undefined;
  /** At every step of a change. The parent may keep a value of its own. */
  onValueChange: (value: SliderValue) => void;
  /** A change was finished. */
  onValueCommit: (value: SliderValue) => void;
  /** Runs `then` once the parent has rendered what `onValueChange` told it, also when it refused: `value` is then what it holds. */
  afterRender: (then: () => void) => void;
}

export interface Slider {
  onPointerdown: (event: PointerPress) => void;
  onPointermove: (event: PointerPress) => void;
  onPointerup: (event: PointerPress) => void;
  onPointercancel: () => void;
  onKeydown: (event: KeyPress, index: number) => void;
  /** Put the usual value back: for a double press. */
  reset: () => void;
  /** To be called with the value when the parent gave another one. */
  sync: (value: SliderValue) => void;
  /** Finish the change that is under way: for when the slider goes away. */
  destroy: () => void;
}

/** The behaviour of an amount on a scale, or of a range on one. */
export function createSlider(setup: SliderSetup): Slider {
  /** The thumb a press on the track is moving. */
  let held: number | undefined;
  /** Where the held thumb is, as a share of the track: finer than a step, so that a slow drag adds up. */
  let at = 0;
  let lastX = 0;
  /** Where the press came down and what the value was: a press that has not moved may be the first of two. */
  let press: { x: number; value: SliderValue; moved: boolean } | undefined;
  /** Where the two thumbs of a range stood together when they were pressed: which one is held is known once the pointer goes one way. */
  let together: number | undefined;
  /** A finger that came down and has not said yet whether it drags or scrolls. */
  let finger: { id: number; x: number; y: number } | undefined;
  /** The value the last commit left, or the one a drag started from. */
  let settled: SliderValue | undefined;
  /** The value last given out. The parent says so only after it has rendered. Read at the first need: nothing is read when the slider is made. */
  let latest: SliderValue | undefined;
  let restTimer: ReturnType<typeof setTimeout> | undefined;
  /** A change has started and `onValueCommit` has not told of it yet. */
  let changing = false;

  const scale = (): ReturnType<typeof scaleOf> => scaleOf(setup.options());
  const usual = (): SliderValue | undefined => usualOf(setup.options(), setup.value());

  const now = (): SliderValue => (latest ??= setup.value());

  function sync(value: SliderValue): void {
    latest = value;
  }

  function give(value: SliderValue): void {
    if (String(value) !== String(now())) {
      latest = value;
      setup.onValueChange(value);
      // The parent may have kept its own value: a limit, a refusal.
      setup.afterRender(() => sync(setup.value()));
    }
  }

  function set(index: number, to: number): void {
    const value = setup.value();
    const [low, high] = boundsOf(setup.options(), value, index);
    const next = Math.min(high, Math.max(low, scale().snap(to)));
    if (Array.isArray(value)) {
      give(index === 0 ? [next, value[1]] : [value[0], next]);
    } else {
      give(next);
    }
  }

  function rest(): void {
    clearTimeout(restTimer);
    restTimer = undefined;
  }

  /** Notes where a change starts. Close after the keys or another press, it is part of the same change. */
  function begin(): void {
    if (!changing) {
      changing = true;
      settled = now();
    }
    rest();
  }

  /** Says that a change is finished, unless it came back to where it was. */
  function finish(): void {
    rest();
    if (changing) {
      changing = false;
      if (String(settled) !== String(now())) {
        setup.onValueCommit(now());
      }
    }
  }

  /** Finishes a change once the parent has taken the value or not. What the keys do during a drag is part of the drag. */
  function settle(): void {
    setup.afterRender(() => {
      if (held === undefined) {
        finish();
      }
    });
  }

  /** Says so once nothing follows for a moment: a held key is one change, and so are the two presses that reset. */
  function settleSoon(delay: number): void {
    rest();
    restTimer = setTimeout(settle, delay);
  }

  function reset(): void {
    const value = usual();
    if (setup.options().disabled || value === undefined) {
      return;
    }
    begin();
    give(Array.isArray(value) ? [...value] : value);
    settle();
  }

  function width(): number {
    return setup.track()!.getBoundingClientRect().width;
  }

  function shareAt(x: number): number {
    const box = setup.track()!.getBoundingClientRect();
    return box.width === 0 ? 0 : (x - box.left) / box.width;
  }

  /** How near the usual value a drag is caught: less than a step, or a pixel where steps are finer, so that the values beside it can still be reached. */
  function reach(value: number): number {
    const { max, step, place } = scale();
    const beside = value + step <= max ? value + step : value - step;
    const pixel = 1 / (width() || 1);
    return Math.min(0.012, 0.75 * Math.max(Math.abs(place(beside) - place(value)), pixel));
  }

  /** Moves the held thumb to `at`, caught by the usual value when it is close and the drag is not a fine one. */
  function follow(fine: boolean): void {
    const { place, valueOf } = scale();
    const value = usual();
    const target = Array.isArray(value) ? value[held!] : value;
    const caught = !fine && target !== undefined && Math.abs(place(target) - at) < reach(target);
    set(held!, caught ? target : valueOf(clamp(at)));
  }

  /**
   * Focuses the held thumb without its ring, until a key is pressed on it: the
   * browser shows the ring for a focus from a script. `focusVisible: false`
   * would hide it from the keys that follow as well.
   */
  function focusHeld(): void {
    const el = setup.thumb(held!);
    el?.setAttribute("data-pressed", "");
    el?.addEventListener("blur", unpress, { once: true });
    el?.focus({ preventScroll: true });
  }

  /** Takes the thumb nearest to `x`; where the two of a range stand together, the one the drag then goes for. */
  function grab(event: PointerPress, x: number): void {
    const { place } = scale();
    const value = setup.value();
    begin();
    press = { x, value: now(), moved: false };
    lastX = x;
    at = clamp(shareAt(x));
    const places = valuesOf(value).map(place);
    // Picked up by the thumb, it stays where it is until the pointer moves.
    const picked = places.some((_, index) => setup.thumb(index)?.contains(event.target as Node));
    held = 0;
    together = undefined;
    if (places.length === 2) {
      const [from, to] = places as [number, number];
      const nearer = Math.abs(at - from) - Math.abs(at - to);
      // Of two that stand together, the one that has room to go: at the end of the scale, the first.
      held = nearer < 0 || (nearer === 0 && (at < from || from === 1)) ? 0 : 1;
      // Less than a pixel apart, they cannot be told apart either.
      if ((to - from) * width() < 1 && (picked || (at >= from && at <= to))) {
        together = places[held];
      }
    }
    focusHeld();
    setup.track()!.setPointerCapture?.(event.pointerId);
    if (picked || together !== undefined) {
      at = places[held]!;
    } else {
      follow(event.shiftKey);
    }
  }

  return {
    reset,
    sync,
    destroy: finish,
    onPointerdown(event) {
      if (setup.options().disabled || event.button !== 0) {
        return;
      }
      if (event.pointerType === "touch") {
        finger = { id: event.pointerId, x: event.clientX, y: event.clientY };
        return;
      }
      event.preventDefault();
      grab(event, event.clientX);
    },
    onPointermove(event) {
      if (finger?.id === event.pointerId) {
        const across = Math.abs(event.clientX - finger.x);
        if (across < 6 || across <= Math.abs(event.clientY - finger.y)) {
          return;
        }
        const { x } = finger;
        finger = undefined;
        grab(event, x);
      }
      if (held === undefined || event.clientX === lastX) {
        return;
      }
      press!.moved ||= Math.abs(event.clientX - press!.x) > 3;
      const size = width();
      const moved = size === 0 ? 0 : (event.clientX - lastX) / size;
      // A fine drag starts from where the thumb is, not from how far past the end the pointer went.
      at = event.shiftKey ? clamp(at) + moved * 0.1 : at + moved;
      lastX = event.clientX;
      if (together !== undefined) {
        // A hand that shakes has not chosen a way yet.
        if (!press!.moved) {
          return;
        }
        held = at < together ? 0 : 1;
      }
      follow(event.shiftKey);
      if (together !== undefined && String(now()) !== String(press!.value)) {
        together = undefined;
        focusHeld();
      }
    },
    onPointerup(event) {
      if (finger?.id === event.pointerId) {
        const { x, y } = finger;
        finger = undefined;
        // One that lifts elsewhere was on its way to scroll. A tap is never quite still.
        if (Math.hypot(event.clientX - x, event.clientY - y) < 10) {
          grab(event, x);
        }
      }
      if (held === undefined) {
        return;
      }
      held = undefined;
      setup.track()?.releasePointerCapture?.(event.pointerId);
      if (press!.moved || usual() === undefined) {
        settle();
      } else {
        // As long as a second press can still make it a double one.
        settleSoon(500);
      }
    },
    /** The browser took the gesture for its own: the value goes back to where the drag found it. */
    onPointercancel() {
      finger = undefined;
      if (held !== undefined) {
        held = undefined;
        give(press!.value);
        settle();
      }
    },
    onKeydown(event, index) {
      if (setup.options().disabled || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      // Shift alone makes a drag a fine one.
      if (event.key !== "Shift") {
        setup.thumb(index)?.removeAttribute("data-pressed");
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        if (usual() !== undefined) {
          event.preventDefault();
          reset();
        }
        return;
      }
      const { min, max, step, log, place, valueOf } = scale();
      const value = valuesOf(setup.value())[index]!;
      /** The value `by` steps on, or on a log scale hundredths of the track; always at least a step away. */
      const stepped = (by: number): number => {
        if (!log) {
          return value + by * step;
        }
        const next = valueOf(place(value) + by / 100);
        return Math.abs(next - value) < step ? value + Math.sign(by) * step : next;
      };
      const small = event.shiftKey ? 10 : 1;
      const big = log ? 10 : Math.max(1, Math.round((max - min) / step / 10));
      const to: Record<string, number> = {
        ArrowRight: stepped(small),
        ArrowUp: stepped(small),
        ArrowLeft: stepped(-small),
        ArrowDown: stepped(-small),
        PageUp: stepped(big),
        PageDown: stepped(-big),
        Home: min,
        End: max,
      };
      if (to[event.key] !== undefined) {
        event.preventDefault();
        begin();
        set(index, to[event.key]!);
        settleSoon(350);
      }
    },
  };
}
