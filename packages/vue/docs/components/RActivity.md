# RActivity

One line of what an agent is doing or did: thinking, a tool call, a notice. Given a
body, the line is a button that opens it.

## Example

<!-- demo:start -->
```vue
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
```
<!-- demo:end -->

## Notes

- A row says four things at most, in this order: what it is (`label`), about what
  (`detail`), how long (`time`), and how it ended (`meta`). All are plain text the app
  has already put in the user's language.
- `tone="running"` replaces the icon with a spinner. Colour is kept for `failed`.
- The body is rendered only while the row is open. Put a `.prose prose--sm` in it for
  reasoning, a `.code code--wrap` for the input or the output of a tool.
- Stack rows with a small gap and no dividers. A long run of them is better folded
  into one row whose body holds the rest.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What it is, in the user's language: the name of the tool, "Thinking". |
| `icon` | `IconSource` | `undefined` | An icon: a class, e.g. `i-jannchie-terminal`, or a component. |
| `detail` | `string` | `undefined` | About it, cut when it does not fit: the command, the path, the first line. |
| `meta` | `string` | `undefined` | The outcome at a glance, at the end of the row: "61 passed", "exit 1". |
| `time` | `string` | `undefined` | How long it took or has been taking, as it is to be read: "4.2s". |
| `tone` | `"neutral" \| "running" \| "failed" \| "muted"` | `"neutral"` | `running` is still going (the icon becomes a spinner), `failed` went wrong, `muted` is of little weight. |
| `v-model:open` | `boolean` | `false` | Whether the body is shown. |

### Slots

| Slot | Props | Use |
| --- | --- | --- |
| `default` |  | What the row opens to show. Without it the row is a plain line and cannot be pressed. |
<!-- api:end -->
