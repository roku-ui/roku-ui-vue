import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, effectScope, h, nextTick, ref } from "vue";
import { RActivity, RButton, RComposer, useStickToBottom } from "../src";

function mountComposer(props: Record<string, unknown> = {}, initial = "") {
  const text = ref(initial);
  const wrapper = mount(
    defineComponent({
      render: () =>
        h(RComposer, {
          label: "Message",
          sendLabel: "Send",
          stopLabel: "Stop",
          ...props,
          modelValue: text.value,
          "onUpdate:modelValue": (value: string) => {
            text.value = value;
          },
        }),
    }),
    { attachTo: document.body },
  );
  const composer = wrapper.findComponent(RComposer);
  return {
    text,
    wrapper,
    composer,
    input: wrapper.find("textarea"),
    send: wrapper.find(".icon-btn--primary"),
  };
}

describe("composer", () => {
  it("sends the trimmed text on enter and empties the text area", async () => {
    const { text, composer, input } = mountComposer({}, "  hello \n");
    await input.trigger("keydown", { key: "Enter" });
    expect(composer.emitted("submit")).toEqual([["hello"]]);
    expect(text.value).toBe("");
  });

  it("breaks the line on shift+enter", async () => {
    const { text, composer, input } = mountComposer({}, "hello");
    await input.trigger("keydown", { key: "Enter", shiftKey: true });
    expect(composer.emitted("submit")).toBeUndefined();
    expect(text.value).toBe("hello");
  });

  it("leaves the keys of an input method alone", async () => {
    const { composer, input } = mountComposer({}, "ni");
    await input.trigger("compositionstart");
    await input.trigger("keydown", { key: "Enter" });
    expect(composer.emitted("submit")).toBeUndefined();
    expect(composer.emitted("keydown")).toBeUndefined();
    // WebKit: the Enter that commits the word arrives just after the composition ended.
    const end = new Event("compositionend");
    input.element.dispatchEvent(end);
    const late = new KeyboardEvent("keydown", { key: "Enter", cancelable: true });
    Object.defineProperty(late, "timeStamp", { value: end.timeStamp + 20 });
    input.element.dispatchEvent(late);
    expect(composer.emitted("submit")).toBeUndefined();
    const later = new KeyboardEvent("keydown", { key: "Enter", cancelable: true });
    Object.defineProperty(later, "timeStamp", { value: end.timeStamp + 500 });
    input.element.dispatchEvent(later);
    expect(composer.emitted("submit")).toEqual([["ni"]]);
  });

  it("sends nothing while empty or disabled, and says so on the send key", async () => {
    const empty = mountComposer({}, "   ");
    expect(empty.send.attributes("aria-disabled")).toBe("true");
    await empty.input.trigger("keydown", { key: "Enter" });
    await empty.send.trigger("click");
    expect(empty.composer.emitted("submit")).toBeUndefined();

    const disabled = mountComposer({ disabled: true }, "hello");
    await disabled.input.trigger("keydown", { key: "Enter" });
    expect(disabled.composer.emitted("submit")).toBeUndefined();
    expect(disabled.text.value).toBe("hello");

    const ready = mountComposer({}, "hello");
    expect(ready.send.attributes("aria-disabled")).toBe("false");
    await ready.send.trigger("click");
    expect(ready.composer.emitted("submit")).toEqual([["hello"]]);
  });

  it('sends on ctrl+enter only, with submit-key="mod-enter"', async () => {
    const { composer, input } = mountComposer({ submitKey: "mod-enter" }, "hello");
    await input.trigger("keydown", { key: "Enter" });
    expect(composer.emitted("submit")).toBeUndefined();
    await input.trigger("keydown", { key: "Enter", ctrlKey: true });
    expect(composer.emitted("submit")).toEqual([["hello"]]);
  });

  it("shows the stop key and stops on esc only while running", async () => {
    const idle = mountComposer();
    expect(idle.wrapper.find(".ri-stop").exists()).toBe(false);
    await idle.input.trigger("keydown", { key: "Escape" });
    expect(idle.composer.emitted("stop")).toBeUndefined();

    const running = mountComposer({ running: true });
    const stop = running.wrapper.find('[aria-label="Stop"]');
    expect(stop.exists()).toBe(true);
    await running.input.trigger("keydown", { key: "Escape" });
    await stop.trigger("click");
    expect(running.composer.emitted("stop")).toHaveLength(2);
  });

  it("sends with the text empty when something else is to be sent", async () => {
    const { composer, send } = mountComposer({ sendable: true }, "");
    expect(send.attributes("aria-disabled")).toBe("false");
    await send.trigger("click");
    expect(composer.emitted("submit")).toEqual([[""]]);
  });

  it("leaves shift+esc to the page while running", async () => {
    const { composer, input } = mountComposer({ running: true });
    await input.trigger("keydown", { key: "Escape", shiftKey: true });
    expect(composer.emitted("stop")).toBeUndefined();
  });

  it("gives its class to the box and every other attribute to the text area", () => {
    const { wrapper, input } = mountComposer({
      class: "w-full",
      name: "prompt",
      "aria-describedby": "hint",
      "data-composer-input": "",
    });
    expect(wrapper.find(".composer").classes()).toContain("w-full");
    expect(input.classes()).not.toContain("w-full");
    expect(input.attributes("name")).toBe("prompt");
    expect(input.attributes("aria-describedby")).toBe("hint");
    expect(input.attributes("data-composer-input")).toBe("");
  });

  it("draws the send key with the icon it is given and exposes its text area", () => {
    const { wrapper, composer } = mountComposer({ sendIcon: "i-queue" });
    expect(wrapper.find(".icon-btn--primary .i-queue").exists()).toBe(true);
    expect((composer.vm as unknown as { textarea: HTMLTextAreaElement }).textarea).toBe(
      wrapper.find("textarea").element,
    );
  });

  it("lets the app take a key first", async () => {
    const { composer, input } = mountComposer(
      { onKeydown: (event: KeyboardEvent) => event.preventDefault() },
      "hello",
    );
    await input.trigger("keydown", { key: "Enter" });
    expect(composer.emitted("submit")).toBeUndefined();
  });

  it("hands over pasted files and leaves pasted text to the browser", async () => {
    const { composer, input } = mountComposer();
    const file = new File(["x"], "build.log", { type: "text/plain" });
    await input.trigger("paste", { clipboardData: { files: [file] } });
    await input.trigger("paste", { clipboardData: { files: [] } });
    expect(composer.emitted("files")).toEqual([[[file]]]);
  });
});

describe("activity", () => {
  it("is a plain line without a body", () => {
    const wrapper = mount(RActivity, {
      props: { label: "Read", icon: "i-file", detail: "package.json", meta: "48 lines" },
    });
    const row = wrapper.find(".activity");
    expect(row.element.tagName).toBe("DIV");
    expect(row.attributes("aria-expanded")).toBeUndefined();
    expect(row.find(".activity__caret").exists()).toBe(false);
    expect(row.text()).toBe("Readpackage.json48 lines");
  });

  it("opens and closes its body", async () => {
    const wrapper = mount(RActivity, {
      props: { label: "Bash" },
      slots: { default: () => h("pre", "output") },
    });
    const row = wrapper.find("button.activity");
    expect(row.attributes("aria-expanded")).toBe("false");
    expect(wrapper.find(".activity__body").exists()).toBe(false);
    await row.trigger("click");
    expect(row.attributes("aria-expanded")).toBe("true");
    expect(wrapper.find(".activity__body").attributes("id")).toBe(row.attributes("aria-controls"));
    expect(wrapper.find(".activity__body").text()).toBe("output");
    await row.trigger("click");
    expect(wrapper.find(".activity__body").exists()).toBe(false);
  });

  it("shows a spinner while running and marks a failure", () => {
    const running = mount(RActivity, { props: { label: "Edit", icon: "i-edit", tone: "running" } });
    expect(running.find(".activity__icon").classes()).toContain("spinner");
    expect(running.find(".activity").classes()).toContain("activity--running");
    const failed = mount(RActivity, {
      props: { label: "Bash", icon: "i-terminal", tone: "failed" },
    });
    expect(failed.find(".activity__icon").classes()).toContain("i-terminal");
    expect(failed.find(".activity").classes()).toContain("activity--failed");
  });
});

describe("copy button", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("copies, shows a tick for a moment, and reports a refusal", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue();
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const wrapper = mount(RButton, {
      props: { copy: () => "pnpm build", label: "Copy", copiedLabel: "Copied" },
    });
    await wrapper.trigger("click");
    await vi.waitFor(() => expect(wrapper.emitted("copied")).toEqual([[true]]));
    expect(writeText).toHaveBeenCalledWith("pnpm build");
    expect(wrapper.find(".ri-check").exists()).toBe(true);
    expect(wrapper.attributes("aria-label")).toBe("Copied");
    vi.advanceTimersByTime(1600);
    await nextTick();
    expect(wrapper.find(".ri-copy").exists()).toBe(true);
    expect(wrapper.attributes("aria-label")).toBe("Copy");

    writeText.mockRejectedValueOnce(new Error("denied"));
    await wrapper.trigger("click");
    await vi.waitFor(() => expect(wrapper.emitted("copied")).toEqual([[true], [false]]));
    expect(wrapper.find(".ri-copy").exists()).toBe(true);
  });
});

// A scrolling box whose sizes the test decides: happy-dom lays nothing out.
function scroller(height: number, content: number) {
  const el = document.createElement("div");
  const size = { content };
  let top = 0;
  Object.defineProperty(el, "clientHeight", { get: () => height });
  Object.defineProperty(el, "scrollHeight", { get: () => size.content });
  Object.defineProperty(el, "scrollTop", {
    get: () => top,
    set: (value: number) => {
      top = Math.max(0, Math.min(value, size.content - height));
    },
  });
  document.body.append(el);
  function grow(by: number): void {
    size.content += by;
    el.append(document.createElement("p"));
  }
  function scrollTo(value: number): void {
    el.scrollTop = value;
    el.dispatchEvent(new Event("scroll"));
  }
  return { el, grow, scrollTo };
}

const frames = () => new Promise((resolve) => setTimeout(resolve, 60));

describe("stick to bottom", () => {
  it("follows the end until the reader scrolls up, and again once they are back", async () => {
    const { el, grow, scrollTo } = scroller(100, 400);
    const scope = effectScope();
    const { following, toBottom } = scope.run(() => useStickToBottom(ref(el)))!;
    await frames();
    expect(el.scrollTop).toBe(300);

    grow(200);
    await frames();
    expect(el.scrollTop).toBe(500);
    expect(following.value).toBe(true);

    scrollTo(350);
    expect(following.value).toBe(false);
    grow(200);
    await frames();
    expect(el.scrollTop).toBe(350);

    // Scrolling down, but the end has moved far away meanwhile: still reading.
    scrollTo(450);
    expect(following.value).toBe(false);
    // Down to within the slack of the end: following again.
    scrollTo(670);
    expect(following.value).toBe(true);
    grow(100);
    await frames();
    expect(el.scrollTop).toBe(800);

    scrollTo(100);
    toBottom();
    expect(following.value).toBe(true);
    expect(el.scrollTop).toBe(800);

    scope.stop();
    scrollTo(0);
    grow(100);
    await frames();
    expect(el.scrollTop).toBe(0);
  });

  it("lands on an end still being measured, and only the reader stops it", async () => {
    const { el, grow, scrollTo } = scroller(100, 400);
    const scope = effectScope();
    // A virtualizer's jump, which lets it draw and measure more of the end each time.
    let jumps = 0;
    const toEnd = () => {
      jumps++;
      if (jumps < 6) {
        grow(300);
      }
    };
    const { following, toBottom } = scope.run(() => useStickToBottom(ref(el), { toEnd }))!;
    await frames();
    scrollTo(0);
    expect(following.value).toBe(false);
    jumps = 2;
    toBottom();
    await frames();
    await frames();
    expect(jumps).toBeGreaterThan(3);
    expect(el.scrollTop).toBe(el.scrollHeight - 100);
    // A measured row shorter than its guess clamps the box: not the reader's doing.
    toBottom();
    scrollTo(el.scrollTop - 50);
    expect(following.value).toBe(true);
    // A wheel, then a scroll up: the reader's.
    el.dispatchEvent(new Event("wheel"));
    scrollTo(el.scrollTop - 50);
    expect(following.value).toBe(false);
    scope.stop();
  });
});
