import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Select, Slider, toaster, ToastHost } from "../src";
import "../../css/dev/roku.css";
import "../../css/dev/roku-tokens.css";
import "../../css/dev/pilot.css";

const sorts = [
  { value: "recent", label: "Recently added" },
  { value: "plays", label: "Play count", note: "high to low" },
  { value: "title", label: "Title", disabled: true },
];
const currencies = [
  { value: "usd", label: "US dollar", keywords: ["USD"], group: "Americas" },
  { value: "cad", label: "Canadian dollar", keywords: ["CAD"], group: "Americas" },
  { value: "eur", label: "Euro", keywords: ["EUR"], group: "Europe" },
  { value: "jpy", label: "Yen", keywords: ["JPY"], group: "Asia" },
  { value: "krw", label: "Won", keywords: ["KRW"], group: "Asia" },
];

function Bell() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M4 11V7a4 4 0 0 1 8 0v4l1 1H3zM7 14h2" />
    </svg>
  );
}

function App() {
  const [sort, setSort] = useState("recent");
  const [currency, setCurrency] = useState<string | null>(null);
  const [volume, setVolume] = useState(50);
  const [price, setPrice] = useState<[number, number]>([20, 80]);
  return (
    <>
      <div className="page__row">
        <Button variant="primary" onClick={() => toaster.show("Saved")}>
          Save
        </Button>
        <Button
          onClick={() =>
            toaster.show({
              message: "Deleted",
              description: "notes.md",
              tone: "danger",
              action: { label: "Undo", onSelect: () => toaster.show("Restored") },
            })
          }
        >
          Delete
        </Button>
        <Button loading>Loading</Button>
        <Button icon={Bell} label="Notifications" />
        <Button copy="pnpm add @roku-ui/react" label="Copy" copiedLabel="Copied" />
      </div>
      <div className="page__row">
        <Select label="Sort by" options={sorts} value={sort} onValueChange={setSort} />
        <Select
          label="Currency"
          options={currencies}
          value={currency}
          onValueChange={setCurrency}
          placeholder="Currency"
          searchLabel="Search currencies"
          emptyLabel="No match"
        />
      </div>
      <div className="page__row">
        <Slider
          label="Volume"
          value={volume}
          onValueChange={setVolume}
          resetTo={50}
          marks={[0, { value: 50, label: "Default" }, 100]}
          onValueCommit={(value) => toaster.show({ message: `Volume ${value}`, key: "volume" })}
        />
        <span className="page__value">{volume}</span>
      </div>
      <div className="page__row">
        <Slider
          label="Price"
          value={price}
          onValueChange={setPrice}
          startLabel="From"
          endLabel="To"
        />
        <span className="page__value">{price.join(" – ")}</span>
      </div>
      <ToastHost />
    </>
  );
}

createRoot(document.querySelector("#app")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
