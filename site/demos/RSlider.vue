<script setup lang="ts">
import { RSlider } from '@roku-ui/vue'
import { ref } from 'vue'

const price = ref<[number, number]>([20, 120])
const temperature = ref(0.7)
</script>

<template>
  <div class="grid w-72 gap-6">
    <RSlider
      v-model="price"
      label="Price"
      start-label="Lowest price"
      end-label="Highest price"
      :max="200"
      :step="5"
      :format="value => `$${value}`"
    />
    <RSlider
      v-model="temperature"
      label="Temperature"
      :max="2"
      :step="0.1"
      :marks="[{ value: 0, label: '0' }, { value: 1, label: '1' }, { value: 2, label: '2' }]"
    />
  </div>
</template>
