// The behaviour every framework package shares, on the React components. In
// StrictMode, which mounts everything twice: a controller has to bear it.
import type { Props } from "@roku-ui/spec";
import type { ComponentType } from "react";
import { describeComponents } from "@roku-ui/spec";
import { act, StrictMode, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, hasOpenLayer, Select, Slider, toaster, ToastHost } from "../src";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const components = { Button, Select, Slider, ToastHost } as unknown as Record<
  string,
  ComponentType<Props>
>;

/** Where a component is mounted. */
function page(): HTMLElement {
  const root = document.createElement("div");
  document.body.append(root);
  return root;
}

describeComponents({
  mount(component, initial, text) {
    const Component = components[component]!;
    let change!: (next: Props) => void;
    function Parent() {
      const [props, setProps] = useState(initial);
      useLayoutEffect(() => {
        change = (next) => setProps((before) => ({ ...before, ...next }));
      }, []);
      return <Component {...props}>{text}</Component>;
    }
    const root = createRoot(page());
    root.render(
      <StrictMode>
        <Parent />
      </StrictMode>,
    );
    return {
      set: (next) => change(next),
      unmount: () => root.unmount(),
    };
  },
  act: (run) => act(async () => run()),
  toaster,
  hasOpenLayer,
});
