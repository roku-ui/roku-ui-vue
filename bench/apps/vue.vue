<script setup lang="ts">
import type { Scene } from '../suite'
import { RButton, RSelect, RSlider, RToastHost, useToast } from '@roku-ui/vue'
import { computed, ref } from 'vue'
import { empty, expose, makeOptions } from '../suite'

const scene = ref<Scene>({ ...empty })
const chosen = ref<number | null>(0)
const options = computed(() => makeOptions(scene.value.options))

expose({
  set: next => Object.assign(scene.value, next),
  toast: message => useToast().show({ message, key: 'step' }),
})
</script>

<template>
  <RButton
    v-for="index in scene.buttons"
    :key="index"
    icon="ri ri-check"
  >
    {{ scene.text }}
  </RButton>
  <template
    v-for="index in scene.sliders"
    :key="index"
  >
    <RSlider
      v-if="index === 1"
      v-model="scene.value"
      label="Amount"
    />
    <RSlider
      v-else
      :model-value="50"
      label="Amount"
    />
  </template>
  <RSelect
    v-if="scene.options > 0"
    v-model="chosen"
    :options="options"
    label="Option"
    search-label="Search"
  />
  <RToastHost />
</template>
