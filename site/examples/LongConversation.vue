<script setup lang="ts">
import { RButton, useProgressiveFill, useStickToBottom } from "@roku-ui/vue";
import { computed, ref, useTemplateRef } from "vue";

interface Turn {
  id: number;
  prompt: string;
  answer: string[];
}

// A session of 400 turns, answers of one to six paragraphs.
const sentence =
  "The step reads the config, checks each path it names and writes what it found to the log before the next one starts.";
function makeTurn(id: number): Turn {
  return {
    id,
    prompt: `Question ${id + 1}: what does step ${id + 1} do?`,
    answer: Array.from(
      { length: 1 + ((id * 7) % 6) },
      (_, n) => `${n === 0 ? `Step ${id + 1}. ` : ""}${sentence.repeat(1 + ((id + n) % 3))}`,
    ),
  };
}
const turns = ref(Array.from({ length: 400 }, (_, id) => makeTurn(id)));

const scroller = useTemplateRef<HTMLElement>("scroller");
const { following, toBottom } = useStickToBottom(scroller);
// The latest turns first: the session opens at its end.
const { start, end } = useProgressiveFill(() => turns.value.length, { fromEnd: true });
const drawn = computed(() => turns.value.slice(start.value, end.value));

function add(): void {
  turns.value.push(makeTurn(turns.value.length));
  toBottom();
}
</script>

<template>
  <div class="w-full flex flex-col gap-2">
    <div class="flex items-center gap-2">
      <RButton label="Add a turn" size="sm" @click="add" />
      <span class="text-sm text-text-3 tabular-nums"
        >{{ end - start }} of {{ turns.length }} turns drawn</span
      >
    </div>
    <div class="chat" style="height: 26rem">
      <div ref="scroller" class="chat__scroll">
        <div class="chat__column">
          <section
            v-for="turn in drawn"
            :key="turn.id"
            class="offscreen flex flex-col gap-4"
            style="--offscreen-size: 16rem"
          >
            <div class="message message--user">
              <div class="message__body">
                {{ turn.prompt }}
              </div>
            </div>
            <div class="message">
              <div class="message__body prose">
                <p v-for="(paragraph, n) in turn.answer" :key="n">
                  {{ paragraph }}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
      <div class="chat__dock">
        <button v-if="!following" type="button" class="chat__jump" @click="toBottom">
          <span class="ri ri-arrow-down" aria-hidden="true" />
          Latest
        </button>
      </div>
    </div>
  </div>
</template>
