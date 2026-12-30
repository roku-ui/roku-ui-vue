<script setup lang="ts">
import { RSlider } from "@roku-ui/vue";
import { ref } from "vue";

const price = ref<[number, number]>([20, 120]);
const temperature = ref(0.7);
const population = ref(3000);
const warmth = ref(-3);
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
      :format="(value) => `$${value}`"
    />
    <RSlider
      v-model="temperature"
      label="Temperature"
      :max="2"
      :step="0.1"
      :marks="[
        { value: 0, label: '0' },
        { value: 1, label: '1' },
        { value: 2, label: '2' },
      ]"
    />
    <RSlider
      v-model="population"
      label="Population"
      :min="100"
      :max="100_000"
      :step="100"
      scale="log"
      :marks="[
        { value: 100, label: '100' },
        { value: 3000, label: '3k' },
        { value: 100_000, label: '100k' },
      ]"
      :reset-to="3000"
    />
    <RSlider
      v-model="warmth"
      label="Warmth"
      :min="-10"
      :max="10"
      :origin="0"
      :marks="[0]"
      :reset-to="0"
    />
  </div>
</template>
