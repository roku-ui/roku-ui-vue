# RComposer

Where the person writes to an assistant: a text area that grows with the text, a send
key, and a stop key while an answer is on its way.

## Example

A whole conversation: the composer, the messages over it, and the list kept at its end
while the answer arrives.

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RActivity, RButton, RComposer, useStickToBottom } from "@roku-ui/vue";
import { onBeforeUnmount, ref, useTemplateRef } from "vue";

interface Step {
  icon: string;
  label: string;
  detail: string;
  meta?: string;
  running: boolean;
}

interface Turn {
  id: number;
  prompt: string;
  steps: Step[];
  answer: string;
}

const reply =
  "The build script calls rm -rf, which Windows does not have.\n\nUse a Node script for the clean step and the same command runs everywhere.";

const turns = ref<Turn[]>([
  {
    id: 0,
    prompt: "Why does the build fail on Windows?",
    steps: [
      {
        icon: "i-jannchie-terminal",
        label: "Bash",
        detail: "pnpm build",
        meta: "exit 1",
        running: false,
      },
    ],
    answer: reply,
  },
]);
const draft = ref("");
const running = ref(false);

const scroller = useTemplateRef<HTMLElement>("scroller");
const { following, toBottom } = useStickToBottom(scroller);

// A stand-in for the model: a step, then the answer a word at a time.
let timer: ReturnType<typeof setInterval> | undefined;

function send(prompt: string): void {
  stop();
  const words = reply.split(/(?<= )/);
  turns.value.push({ id: turns.value.length, prompt, steps: [], answer: "" });
  const turn = turns.value.at(-1)!;
  running.value = true;
  toBottom();
  let tick = 0;
  timer = setInterval(() => {
    tick += 1;
    if (tick === 4) {
      turn.steps.push({
        icon: "i-jannchie-file-text",
        label: "Read",
        detail: "package.json",
        running: true,
      });
    } else if (tick === 14) {
      Object.assign(turn.steps[0]!, { running: false, meta: "48 lines" });
    } else if (tick > 14 && words.length > 0) {
      turn.answer += words.shift();
    } else if (tick > 14) {
      stop();
    }
  }, 90);
}

function stop(): void {
  clearInterval(timer);
  running.value = false;
  for (const step of turns.value.at(-1)?.steps ?? []) {
    step.running = false;
  }
}

onBeforeUnmount(stop);
</script>

<template>
  <div class="chat w-full" style="height: 26rem">
    <div ref="scroller" class="chat__scroll">
      <div class="chat__column">
        <template v-for="turn in turns" :key="turn.id">
          <div class="message message--user">
            <div class="message__body">
              {{ turn.prompt }}
            </div>
          </div>
          <RActivity
            v-for="step in turn.steps"
            :key="step.label"
            :icon="step.icon"
            :label="step.label"
            :detail="step.detail"
            :meta="step.meta"
            :tone="step.running ? 'running' : step.meta === 'exit 1' ? 'failed' : 'neutral'"
          />
          <div v-if="turn.answer" class="message">
            <div class="message__body prose">
              <p v-for="paragraph in turn.answer.split('\n\n')" :key="paragraph">
                {{ paragraph }}
              </p>
            </div>
            <div class="message__actions">
              <RButton size="sm" :copy="turn.answer" label="Copy" copied-label="Copied" />
            </div>
          </div>
        </template>
      </div>
    </div>

    <div class="chat__dock">
      <button v-if="!following" type="button" class="chat__jump" @click="toBottom">
        <span class="ri ri-arrow-down" aria-hidden="true" />
        Latest
      </button>
      <div class="chat__column">
        <RComposer
          v-model="draft"
          label="Message"
          send-label="Send"
          stop-label="Stop"
          placeholder="Ask about this project"
          :running="running"
          @submit="send"
          @stop="stop"
        >
          <template #tools>
            <RButton icon="i-jannchie-paperclip" label="Attach a file" size="sm" />
          </template>
        </RComposer>
      </div>
    </div>
  </div>
</template>
```
<!-- demo:end -->

## Notes

- Enter sends and Shift+Enter breaks the line. With `submit-key="mod-enter"` it is the
  other way round, for texts that are long.
- The keys of an input method are left alone: the Enter that picks a word in Chinese,
  Japanese or Korean does not send.
- On `submit` the text area is already empty. To let the person try again after a
  failure, write the text back into the model.
- While `running`, Esc and the stop key emit `stop`. Sending stays possible; whether a
  message sent meanwhile waits in a queue or steers the answer is the app's choice.
- Pasted and dropped files arrive in `files`. The composer does not keep them: show
  them in the `top` slot as [`.attachment`](../reference/classes.md#attachment) tiles.
- For a menu over the composer (commands after `/`), listen to `keydown` and call
  `event.preventDefault()` on the keys the menu takes.
- `class` and `style` go to the box; every other attribute (`name`, `aria-describedby`,
  the `aria-activedescendant` of that menu, `data-*`) goes to the text area. The text
  area itself is exposed as `textarea`, for an app that places the caret: a history of
  sent messages walked with the arrow keys.
- With files attached, pass `sendable`: the send key works with the text empty and
  `submit` carries `''`. `send-icon` changes the key's icon when sending means
  something else while `running`, such as queueing the message.
- Shift+Esc never stops: a page binds it to come back to the composer.
- The page around it is the [conversation recipe](../recipes.md#a-conversation).

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The accessible name of the text area, in the user's language: "Message". |
| `sendLabel` (required) | `string` |  | What the send key does, in the user's language: its accessible name and tooltip. |
| `stopLabel` | `string` | `undefined` | The same for the stop key. Needed with `running`. |
| `placeholder` | `string` | `undefined` | Shown while the text area is empty. |
| `running` | `boolean` |  | An answer is on its way: the stop key shows, and Esc presses it. Sending stays possible; what a message sent meanwhile does is the app's choice. |
| `disabled` | `boolean` |  | Nothing can be sent now. The text can still be written. |
| `submitKey` | `"enter" \| "mod-enter"` | `"enter"` | Which key sends. `enter`: Enter sends and Shift+Enter breaks the line. `mod-enter`: Ctrl or ⌘ with Enter sends, Enter breaks the line (for long texts). |
| `sendable` | `boolean` |  | There is something to send besides the text, such as files attached in `top`: the send key works with the text empty, and `submit` carries `''`. |
| `sendIcon` | `IconSource` | `"ri ri-arrow-up"` | An icon, a class or a component, of the send key, for a send that does something else while `running`: queue the message. |
| `v-model` (required) | `string` |  | The text being written. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `submit` | `[text: string]` | Send was asked for, with the text trimmed. The text area is emptied. |
| `stop` | `[]` | The stop key or Esc was pressed while `running`. |
| `files` | `[files: File[]]` | Files were pasted or dropped on the composer. |
| `keydown` | `[event: KeyboardEvent]` | A key went down in the text area, before the composer acts on it. Call `preventDefault()` to take the key (a menu of commands open over the composer). Not sent for the keys of an input method. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `top` |  | Over the text: the attachments. |
| `tools` |  | The left of the row of controls: attach, the model, a mode. |
| `actions` |  | Just before the send key. |
<!-- api:end -->
