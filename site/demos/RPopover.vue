<script setup lang="ts">
import { RPopover, RSwitch } from '@roku-ui/vue'
import { ref } from 'vue'

const artist = ref('')
const onlyLiked = ref(false)
</script>

<template>
  <RPopover>
    <template #trigger="{ toggle, attrs }">
      <button type="button" class="btn" v-bind="attrs" @click="toggle">
        <span class="i-jannchie-filter" aria-hidden="true" />
        Filters
      </button>
    </template>
    <template #default="{ close }">
      <div class="grid w-64 gap-3 p-3">
        <label class="field">
          <span class="field__label">Artist</span>
          <input v-model="artist" class="input" placeholder="Any">
        </label>
        <div class="flex items-center justify-between gap-3">
          <span>Only liked</span>
          <RSwitch v-model="onlyLiked" label="Only liked" />
        </div>
        <button type="button" class="btn btn--primary btn--wide" @click="close">
          Apply
        </button>
      </div>
    </template>
  </RPopover>
</template>
