// The behaviour every framework package shares, on the Vue components.
import type { Props } from "@roku-ui/spec";
import type { Component } from "vue";
import { describeComponents } from "@roku-ui/spec";
import { createApp, h, nextTick, shallowRef } from "vue";
import { hasOpenLayer, RButton, RSelect, RSlider, RToastHost, useToast } from "../src";

const components: Record<string, Component> = {
  Button: RButton,
  Select: RSelect as Component,
  Slider: RSlider,
  ToastHost: RToastHost,
};

/** Vue's names for the props React and Solid share. */
const names: Record<string, string> = {
  value: "modelValue",
  onValueChange: "onUpdate:modelValue",
  onValueCommit: "onChange",
};

function translate(props: Props): Props {
  return Object.fromEntries(
    Object.entries(props).map(([name, value]) => [names[name] ?? name, value]),
  );
}

/** Where a component is mounted. */
function page(): HTMLElement {
  const root = document.createElement("div");
  document.body.append(root);
  return root;
}

describeComponents({
  mount(component, initial, text) {
    const props = shallowRef(initial);
    const app = createApp(() =>
      h(
        components[component]!,
        translate(props.value),
        text === undefined ? undefined : () => text,
      ),
    );
    const root = page();
    app.mount(root);
    return {
      set(next) {
        props.value = { ...props.value, ...next };
      },
      unmount: () => app.unmount(),
    };
  },
  async act(run) {
    run();
    // One for what was told to the parent, one for what is done once it has rendered.
    await nextTick();
    await nextTick();
    await nextTick();
  },
  toaster: useToast(),
  hasOpenLayer,
});
