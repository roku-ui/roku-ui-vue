// The work, the same for every app: it drives the page as a person would and
// stops the clock when the page shows the result, laid out.

/** What is on the page. */
export interface Scene {
  buttons: number;
  /** Written on every button: a change draws them all again. */
  text: string;
  sliders: number;
  /** The value of the first slider; the others stay at 50. */
  value: number;
  /** How many options the select has, or 0 for no select. */
  options: number;
}

export interface App {
  /** Change what is on the page. */
  set: (scene: Partial<Scene>) => void;
  toast: (message: string) => void;
}

export const empty: Scene = { buttons: 0, text: "Save", sliders: 0, value: 50, options: 0 };

const words = ["amber", "birch", "cedar", "delta", "ember"];

export function makeOptions(count: number): Array<{ value: number; label: string; group: string }> {
  return Array.from({ length: count }, (_, index) => ({
    value: index,
    label: `${words[index % words.length]} ${index}`,
    group: `Group ${Math.floor(index / 50)}`,
  }));
}

const all = (selector: string): NodeListOf<HTMLElement> => document.querySelectorAll(selector);
const one = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;

const channel = new MessageChannel();

/** The next task: after the microtasks, and what React schedules. */
function task(): Promise<void> {
  return new Promise((resolve) => {
    channel.port1.addEventListener("message", () => resolve(), { once: true });
    channel.port1.start();
    channel.port2.postMessage(null);
  });
}

/** Until the page shows it. */
async function until(shown: () => boolean): Promise<void> {
  await Promise.resolve();
  for (let turn = 0; !shown(); turn++) {
    if (turn > 100_000) {
      throw new Error(`Never shown: ${shown}`);
    }
    await task();
  }
}

/** Milliseconds from `run` to the page showing its result, laid out. */
async function time(run: () => void, shown: () => boolean): Promise<number> {
  const start = performance.now();
  run();
  await until(shown);
  void document.body.offsetHeight;
  return performance.now() - start;
}

function frames(count: number): Promise<void> {
  return new Promise((resolve) => {
    const next = (left: number): void =>
      void requestAnimationFrame(() => (left > 1 ? next(left - 1) : resolve()));
    next(count);
  });
}

/** Long enough for what is leaving to have left. */
async function rest(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 350));
  await frames(2);
}

function press(target: Element, key: string): void {
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

function point(target: Element, type: string, clientX: number): void {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, pointerId: 1 }),
  );
}

function type(input: HTMLInputElement, text: string): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

type Times = Record<string, number>;

async function buttons(app: App): Promise<Times> {
  const mount = await time(
    () => app.set({ buttons: 1000 }),
    () => all(".btn").length === 1000,
  );
  await rest();
  const change = await time(
    () => app.set({ text: "Saved" }),
    () => all(".btn")[999]!.textContent.trim() === "Saved",
  );
  await rest();
  const unmount = await time(
    () => app.set({ buttons: 0, text: "Save" }),
    () => all(".btn").length === 0,
  );
  await rest();
  return {
    "mount 1000 buttons": mount,
    "change the text of 1000 buttons": change,
    "unmount 1000 buttons": unmount,
  };
}

async function sliders(app: App): Promise<Times> {
  const mount = await time(
    () => app.set({ sliders: 200 }),
    () => all(".scale").length === 200,
  );
  await rest();

  const track = one(".scale__track");
  const thumb = one(".scale__thumb");
  // Synthetic pointers cannot be captured.
  track.setPointerCapture = () => {};
  track.releasePointerCapture = () => {};
  const box = track.getBoundingClientRect();
  const at = (value: number): number => box.left + (box.width * value) / 100;
  point(track, "pointerdown", at(0));
  await until(() => thumb.ariaValueNow === "0");
  let drag = 0;
  for (let value = 1; value <= 100; value++) {
    drag += await time(
      () => point(track, "pointermove", at(value)),
      () => thumb.ariaValueNow === String(value),
    );
  }
  point(track, "pointerup", at(100));
  await rest();

  app.set({ sliders: 0, value: 50 });
  await rest();
  return { "mount 200 sliders": mount, "drag one of 200 sliders, 100 steps": drag };
}

async function select(app: App): Promise<Times> {
  app.set({ options: 1000 });
  await until(() => all(".select-trigger").length === 1);
  await rest();
  const open = await time(
    () => one(".select-trigger").click(),
    () => all(".menu__item").length === 1000 && one(".select-list").style.top !== "0px",
  );
  await rest();

  const input = one(".select-list__search") as HTMLInputElement;
  let move = 0;
  for (let step = 1; step <= 50; step++) {
    const next = all(".menu__item")[step]!;
    move += await time(
      () => press(input, "ArrowDown"),
      () => next.classList.contains("is-active"),
    );
  }
  const filter = await time(
    () => type(input, "cedar"),
    () => all(".menu__item").length === 200,
  );
  const back = await time(
    () => type(input, ""),
    () => all(".menu__item").length === 1000,
  );
  await rest();

  press(input, "Escape");
  await rest();
  app.set({ options: 0 });
  await rest();
  return {
    "open a select of 1000 options": open,
    "move its highlight, 50 steps": move,
    "filter it to 200 and back": filter + back,
  };
}

async function toasts(app: App): Promise<Times> {
  let change = 0;
  for (let step = 1; step <= 100; step++) {
    change += await time(
      () => app.toast(`Step ${step}`),
      () => document.querySelector(".toast__message")?.textContent === `Step ${step}`,
    );
  }
  one(".toast").click();
  await rest();
  return { "change a toast 100 times": change };
}

const works = { buttons, sliders, select, toasts };

declare global {
  /** One run of the named works, or of all. */
  var runSuite: (names?: Array<keyof typeof works>) => Promise<Times>;
}

export function expose(app: App): void {
  globalThis.runSuite = async (names = ["buttons", "sliders", "select", "toasts"]) => {
    const times: Times = {};
    for (const name of names) {
      Object.assign(times, await works[name](app));
    }
    return times;
  };
}
