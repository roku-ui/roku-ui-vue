// The behaviour of Roku UI, apart from any framework. A framework package
// draws; what a press, a key or a timer does is here.
//
// - A state is a `Store`: read with `get`, followed with `subscribe`.
// - A controller (`createSelect`, `createSlider`) takes functions that read the
//   props and the elements as they are now, and hands back event handlers. It
//   never waits for a framework to render: where that matters it asks for it
//   (`afterRender`, `reveal`, `rendered`).
// - What only depends on the props is a function: `buttonView`, `sliderView`.
// - Nothing touches the page when it is made, so it can be made on a server.
//
// Not published, and so not a public surface: the packages bundle it.

export * from "./button";
export * from "./copy";
export * from "./events";
export * from "./ime";
export * from "./layer";
export * from "./listbox";
export * from "./numbers";
export * from "./options";
export * from "./presence";
export * from "./select";
export * from "./slider";
export * from "./store";
export * from "./toast";
export * from "./tooltip";
