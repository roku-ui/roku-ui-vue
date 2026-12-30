import { Button, Select, Slider, toaster, ToastHost } from "@roku-ui/solid";
import { render } from "@solidjs/web";
import { createMemo, createSignal, createStore, Repeat, Show } from "solid-js";
import { empty, expose, makeOptions } from "../suite";
import "@roku-ui/solid/style.css";

function nothing(): void {}

function App() {
  const [scene, setScene] = createStore({ ...empty });
  const [chosen, setChosen] = createSignal<number | null>(0);
  const options = createMemo(() => makeOptions(scene.options));
  expose({
    set: (next) =>
      setScene((draft) => {
        Object.assign(draft, next);
      }),
    toast: (message) => toaster.show({ message, key: "step" }),
  });
  return (
    <>
      <Repeat count={scene.buttons}>
        {() => <Button icon="ri ri-check">{scene.text}</Button>}
      </Repeat>
      <Repeat count={scene.sliders}>
        {(index) =>
          index === 0 ? (
            <Slider
              label="Amount"
              value={scene.value}
              onValueChange={(value) =>
                setScene((draft) => {
                  draft.value = value;
                })
              }
            />
          ) : (
            <Slider label="Amount" value={50} onValueChange={nothing} />
          )
        }
      </Repeat>
      <Show when={scene.options > 0}>
        <Select
          label="Option"
          searchLabel="Search"
          options={options()}
          value={chosen()}
          onValueChange={setChosen}
        />
      </Show>
      <ToastHost />
    </>
  );
}

render(() => <App />, document.querySelector("#app")!);
