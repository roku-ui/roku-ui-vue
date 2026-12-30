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
