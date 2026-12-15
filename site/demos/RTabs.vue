<script setup lang="ts">
import type { TabOption } from '@roku-ui/vue'
import { RSwitch, RTabs } from '@roku-ui/vue'
import { ref } from 'vue'

type Section = 'general' | 'providers' | 'sandbox'

const sections: TabOption<Section>[] = [
  { value: 'general', label: 'General', icon: 'i-jannchie-settings' },
  { value: 'providers', label: 'Providers', icon: 'i-jannchie-cloud', note: '3' },
  { value: 'sandbox', label: 'Sandbox', icon: 'i-jannchie-shield', disabled: true },
]
const section = ref<Section>('general')
const sounds = ref(true)

const views: TabOption[] = [
  { value: 'text', label: 'Text' },
  { value: 'source', label: 'Source' },
]
const view = ref('text')
</script>

<template>
  <!-- A rail down the side: one slot per tab, named after its value -->
  <RTabs v-model="section" :options="sections" label="Settings" vertical class="w-full">
    <template #general>
      <div class="form-row">
        <span>Play a sound when an answer is ready</span>
        <RSwitch v-model="sounds" label="Sounds" />
      </div>
    </template>
    <template #providers>
      <p class="text-text-3 m-0 text-sm">
        Three providers are set up.
      </p>
    </template>
  </RTabs>

  <!-- A row over the part: one slot for them all, told the chosen value -->
  <RTabs v-model="view" :options="views" label="Greeting" class="w-full">
    <template #default="{ value }">
      <p class="text-text-3 m-0 text-sm">
        The greeting as {{ value }}.
      </p>
    </template>
  </RTabs>
</template>
