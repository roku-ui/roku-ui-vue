// The behaviour every framework package shares, on the Solid components.
import type { Props } from "@roku-ui/spec";
import type { Component } from "solid-js";
import { describeComponents } from "@roku-ui/spec";
import { dynamic, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { Button, hasOpenLayer, Select, Slider, toaster, ToastHost } from "../src";

const components = { Button, Select, Slider, ToastHost } as unknown as Record<
  string,
  Component<Props>
>;

/** Where a component is mounted. */
function page(): HTMLElement {
  const root = document.createElement("div");
  document.body.append(root);
  return root;
}

describeComponents({
  mount(component, initial, text) {
    const Tested = dynamic(() => components[component]!, { static: true });
    const [props, setProps] = createSignal(initial);
    const unmount = render(() => <Tested {...props()}>{text}</Tested>, page());
    return {
      set: (next) => setProps((before) => ({ ...before, ...next })),
      unmount,
    };
  },
  async act(run) {
    run();
    flush();
    // What is asked for once that is drawn, and what follows from it.
    for (let turn = 0; turn < 5; turn++) {
      await Promise.resolve();
    }
    flush();
  },
  toaster,
  hasOpenLayer,
});
