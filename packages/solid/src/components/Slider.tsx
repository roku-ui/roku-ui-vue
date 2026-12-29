// An amount on a scale, or a range on one: a price from and to, the hours a
// job may run in, a threshold with the values it usually takes marked under
// it. For one amount with no marks, a plain .slider is enough.
// Renders .scale (components.css).
//
// `value` is a number, or a pair `[from, to]` for a range, which draws two
// thumbs that cannot pass each other. A press on the track moves the nearest
// thumb there; holding Shift, the drag goes at a tenth of the speed. Each thumb
// is an ARIA slider: the arrow keys move it a step, with Shift ten steps, Page
// Up / Page Down a tenth of the scale, Home / End to the ends. With `resetTo`,
// a double press, Delete or Backspace puts the usual value back.
//
// A finger that moves up or down scrolls the page: the value follows only one
// that moves along the track, or that lifts where it came down.
import type { SliderOptions, SliderValue } from "@roku-ui/core";
import type { ComponentProps } from "@solidjs/web";
import { createSlider, sliderProblems, sliderView } from "@roku-ui/core";
import { createEffect, createMemo, For, omit, onSettled, Show } from "solid-js";
import { afterRender, createProblemWarnings } from "../utils/primitives";

/** A number for a number, a pair for a pair. */
type Widened<V extends SliderValue> = V extends number ? number : [number, number];

export interface SliderProps<V extends SliderValue = SliderValue>
  extends SliderOptions, Omit<ComponentProps<"div">, keyof SliderOptions | "children"> {
  /** The amount, or `[from, to]` for a range. */
  value: V;
  /** At every step of a change. */
  onValueChange: (value: Widened<V>) => void;
  /** A change was finished: the drag was let go, or the keys were at rest for a moment. For work too heavy to do at every step of a drag. */
  onValueCommit?: (value: Widened<V>) => void;
}

export function Slider<V extends SliderValue>(props: SliderProps<V>) {
  const rest = omit(
    props,
    "value",
    "onValueChange",
    "onValueCommit",
    "label",
    "min",
    "max",
    "step",
    "marks",
    "scale",
    "origin",
    "resetTo",
    "format",
    "startLabel",
    "endLabel",
    "disabled",
    "class",
  );
  let track!: HTMLDivElement;
  const thumbs: HTMLElement[] = [];

  const slider = createSlider({
    options: () => props,
    value: () => props.value,
    track: () => track,
    thumb: (index) => thumbs[index],
    onValueChange: (next) => props.onValueChange(next as Widened<V>),
    onValueCommit: (next) => props.onValueCommit?.(next as Widened<V>),
    afterRender,
  });
  createEffect(
    () => props.value,
    (value) => slider.sync(value),
  );
  onSettled(() => slider.destroy);
  createProblemWarnings(() => sliderProblems("Slider", props, props.value));

  const view = createMemo(() => sliderView(props, props.value));
  const labelled = () => view().ticks.filter((tick) => tick.label);
  const disabled = () => (props.disabled ? "true" : undefined);

  return (
    <div {...rest} class={["scale", props.class]} aria-disabled={disabled()}>
      <div
        ref={(el) => {
          track = el;
        }}
        class="scale__track"
        onPointerDown={slider.onPointerdown}
        onPointerMove={slider.onPointermove}
        onPointerUp={slider.onPointerup}
        onPointerCancel={slider.onPointercancel}
        onDblClick={slider.reset}
      >
        <span class="scale__fill" style={view().fill} />
        <For each={view().ticks} keyed={false}>
          {(tick) => <span class="scale__tick" style={{ left: tick().at }} aria-hidden="true" />}
        </For>
        <For each={view().thumbs} keyed={false}>
          {(thumb, index) => (
            <span
              ref={(el) => {
                thumbs[index] = el;
              }}
              class="scale__thumb"
              role="slider"
              tabindex={props.disabled ? -1 : 0}
              style={{ left: thumb().at }}
              aria-label={thumb().label}
              aria-valuemin={thumb().min}
              aria-valuemax={thumb().max}
              aria-valuenow={thumb().value}
              aria-valuetext={thumb().text}
              aria-disabled={disabled()}
              onKeyDown={(event) => slider.onKeydown(event, index)}
            />
          )}
        </For>
      </div>
      <Show when={labelled().length > 0}>
        <div class="scale__marks" aria-hidden="true">
          <For each={labelled()} keyed={false}>
            {(tick) => (
              <span class="scale__mark" style={{ left: tick().at }}>
                {tick().label}
              </span>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
