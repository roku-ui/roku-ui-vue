<script setup lang="ts">
import { RTime } from "@roku-ui/vue";

const now = Date.now();
const minute = 60_000;
const day = 24 * 60 * minute;
</script>

<template>
  <dl class="data-list">
    <dt>Edited</dt>
    <dd><RTime :value="now - 5 * minute" /></dd>
    <dt>Next backup</dt>
    <dd><RTime :value="now + day" /></dd>
    <dt>Created</dt>
    <dd><RTime :value="now - 90 * day" /></dd>
    <dt>In a narrow column</dt>
    <dd><RTime :value="now - 5 * minute" short /></dd>
  </dl>
</template>
