<script setup lang="ts">
import { RButton, RSecretField } from '@roku-ui/vue'
import { computed, ref } from 'vue'

// The page knows whether a key is kept, never the key.
const stored = ref(true)
const key = ref('')

const hint = computed(() => {
  if (key.value) {
    return 'Not saved yet'
  }
  return stored.value ? 'Kept on this machine' : 'No key yet'
})

function save(): void {
  // Send `key` to the server here; it answers with where the key is kept, not the key.
  stored.value = true
  key.value = ''
}
</script>

<template>
  <div class="panel w-full px-4 py-1">
    <div class="form-row">
      <div class="form-row__text">
        <p class="form-row__label">
          API key
        </p>
        <p class="form-row__hint">
          {{ hint }}
        </p>
      </div>
      <div class="form-row__control">
        <RSecretField
          v-model="key"
          label="API key"
          :stored="stored"
          reveal-label="Show the key"
          clear-label="Remove the key"
          class="w-64"
          @clear="stored = false"
        />
        <RButton variant="primary" :disabled="!key" @click="save">
          Save
        </RButton>
      </div>
    </div>
  </div>
</template>
