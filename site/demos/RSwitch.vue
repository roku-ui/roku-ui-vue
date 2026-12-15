<script setup lang="ts">
import { RSwitch } from '@roku-ui/vue'
import { ref } from 'vue'

const notifications = ref(true)
</script>

<template>
  <div class="form-row w-full">
    <div class="form-row__text">
      <p class="form-row__label">
        Notifications
      </p>
      <p class="form-row__hint">
        When an import finishes.
      </p>
    </div>
    <RSwitch v-model="notifications" label="Notifications" />
  </div>
</template>
