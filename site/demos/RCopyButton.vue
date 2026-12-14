<script setup lang="ts">
import { RCopyButton } from '@roku-ui/vue'

const command = 'pnpm add @roku-ui/vue'
</script>

<template>
  <div class="code w-full">
    <RCopyButton class="code__copy" :text="command" label="Copy" copied-label="Copied" />
    <pre><code>{{ command }}</code></pre>
  </div>
</template>
