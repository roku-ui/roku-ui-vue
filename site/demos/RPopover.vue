<script setup lang="ts">
import { RButton, RPopover, RSwitch } from '@roku-ui/vue'
import { ref } from 'vue'

const artist = ref('')
const onlyLiked = ref(false)
</script>

<template>
  <RPopover label="Filters">
    <template #trigger="{ toggle, attrs }">
      <RButton icon="i-jannchie-filter" v-bind="attrs" @click="toggle">
        Filters
      </RButton>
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
        <RButton variant="primary" wide @click="close">
          Apply
        </RButton>
      </div>
    </template>
  </RPopover>
</template>
