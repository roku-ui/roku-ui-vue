import { Button, Select, Slider, toaster, ToastHost } from "@roku-ui/react";
import { useLayoutEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { empty, expose, makeOptions } from "../suite";
import "@roku-ui/react/style.css";

const range = (count: number): number[] => Array.from({ length: count }, (_, index) => index);
function nothing(): void {}

function App() {
  const [scene, setScene] = useState(empty);
  const [chosen, setChosen] = useState<number | null>(0);
  const options = useMemo(() => makeOptions(scene.options), [scene.options]);
  useLayoutEffect(
    () =>
      expose({
        set: (next) => setScene((before) => ({ ...before, ...next })),
        toast: (message) => toaster.show({ message, key: "step" }),
      }),
    [],
  );
  return (
    <>
      {range(scene.buttons).map((index) => (
        <Button key={index} icon="ri ri-check">
          {scene.text}
        </Button>
      ))}
      {range(scene.sliders).map((index) =>
        index === 0 ? (
          <Slider
            key={index}
            label="Amount"
            value={scene.value}
            onValueChange={(value) => setScene((before) => ({ ...before, value }))}
          />
        ) : (
          <Slider key={index} label="Amount" value={50} onValueChange={nothing} />
        ),
      )}
      {scene.options > 0 && (
        <Select
          label="Option"
          searchLabel="Search"
          options={options}
          value={chosen}
          onValueChange={setChosen}
        />
      )}
      <ToastHost />
    </>
  );
}

createRoot(document.querySelector("#app")!).render(<App />);
