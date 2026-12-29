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
import type { ComponentPropsWithRef } from "react";
import { createSlider, sliderProblems, sliderView } from "@roku-ui/core";
import { memo, useLayoutEffect, useRef } from "react";
import { useAfterRender, useLatest, useOnce } from "../utils/hooks";
import { cx } from "../utils/icon";
import { useProblems } from "../utils/problems";

/** A number for a number, a pair for a pair. */
type Widened<V extends SliderValue> = V extends number ? number : [number, number];

export interface SliderProps<V extends SliderValue = SliderValue>
  extends
    SliderOptions,
    Omit<ComponentPropsWithRef<"div">, keyof SliderOptions | "children" | "defaultValue"> {
  /** The amount, or `[from, to]` for a range. */
  value: V;
  /** At every step of a change. */
  onValueChange: (value: Widened<V>) => void;
  /** A change was finished: the drag was let go, or the keys were at rest for a moment. For work too heavy to do at every step of a drag. */
  onValueCommit?: (value: Widened<V>) => void;
}

function SliderView<V extends SliderValue>({
  value,
  onValueChange,
  onValueCommit,
  label,
  min,
  max,
  step,
  marks,
  scale,
  origin,
  resetTo,
  format,
  startLabel,
  endLabel,
  disabled,
  className,
  ...rest
}: SliderProps<V>) {
  const options = {
    label,
    min,
    max,
    step,
    marks,
    scale,
    origin,
    resetTo,
    format,
    startLabel,
    endLabel,
    disabled,
  };
  const track = useRef<HTMLDivElement>(null);
  const thumbs = useRef<Array<HTMLElement | null>>([]);
  const latest = useLatest({ options, value, onValueChange, onValueCommit });
  const afterRender = useAfterRender();

  const slider = useOnce(() =>
    createSlider({
      options: () => latest.current.options,
      value: () => latest.current.value,
      track: () => track.current,
      thumb: (index) => thumbs.current[index],
      onValueChange: (next) => latest.current.onValueChange(next as Widened<V>),
      onValueCommit: (next) => latest.current.onValueCommit?.(next as Widened<V>),
      afterRender,
    }),
  );
  useLayoutEffect(() => slider.sync(value), [slider, value]);
  useLayoutEffect(() => slider.destroy, [slider]);
  useProblems(() => sliderProblems("Slider", options, value));

  const view = sliderView(options, value);
  const labelled = view.ticks.filter((tick) => tick.label);

  return (
    <div {...rest} className={cx("scale", className)} aria-disabled={disabled || undefined}>
      <div
        ref={track}
        className="scale__track"
        onPointerDown={slider.onPointerdown}
        onPointerMove={slider.onPointermove}
        onPointerUp={slider.onPointerup}
        onPointerCancel={slider.onPointercancel}
        onDoubleClick={slider.reset}
      >
        <span className="scale__fill" style={view.fill} />
        {view.ticks.map((tick) => (
          <span
            key={tick.value}
            className="scale__tick"
            style={{ left: tick.at }}
            aria-hidden="true"
          />
        ))}
        {view.thumbs.map((thumb, index) => (
          <span
            key={index}
            ref={(el) => {
              thumbs.current[index] = el;
            }}
            className="scale__thumb"
            role="slider"
            tabIndex={disabled ? -1 : 0}
            style={{ left: thumb.at }}
            aria-label={thumb.label}
            aria-valuemin={thumb.min}
            aria-valuemax={thumb.max}
            aria-valuenow={thumb.value}
            aria-valuetext={thumb.text}
            aria-disabled={disabled || undefined}
            onKeyDown={(event) => slider.onKeydown(event, index)}
          />
        ))}
      </div>
      {labelled.length > 0 && (
        <div className="scale__marks" aria-hidden="true">
          {labelled.map((tick) => (
            <span key={tick.value} className="scale__mark" style={{ left: tick.at }}>
              {tick.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// Kept as it is while its props are: one that is dragged tells its parent at
// every step, and the parent often draws a whole panel of them. The cast keeps
// the type parameter, which memo loses.
export const Slider = memo(SliderView) as typeof SliderView;
