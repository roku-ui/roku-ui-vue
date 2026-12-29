<script setup lang="ts">
import { RActivity } from "@roku-ui/vue";
import { ref } from "vue";

const thinking = ref(false);
const command = ref(true);
</script>

<template>
  <div class="w-full flex flex-col gap-0.5">
    <RActivity
      v-model:open="thinking"
      icon="i-jannchie-lightbulb"
      label="Thought"
      detail="The clean step is the only one that shells out."
      time="3.1s"
    >
      <div class="prose prose--sm">
        <p>
          The clean step is the only one that shells out. Everything after it is a Node script, so
          replacing that one command is enough.
        </p>
      </div>
    </RActivity>

    <RActivity
      v-model:open="command"
      icon="i-jannchie-terminal"
      label="Bash"
      detail="pnpm build"
      time="1.4s"
      meta="exit 1"
      tone="failed"
    >
      <div class="code code--wrap">
        <pre><code>> rm -rf dist && vite build
'rm' is not recognized as an internal or external command.</code></pre>
      </div>
    </RActivity>

    <RActivity icon="i-jannchie-file-text" label="Read" detail="package.json" meta="48 lines" />
    <RActivity label="Edit" detail="scripts/clean.mjs" tone="running" />
    <RActivity icon="i-jannchie-globe" label="Fetch" detail="skipped: offline" tone="muted" />
  </div>
</template>
