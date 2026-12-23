<script setup lang="ts">
import { RButton, REditable } from '@roku-ui/vue'
import { ref } from 'vue'

const title = ref('Songs for the road')
const editable = ref<InstanceType<typeof REditable>>()
</script>

<template>
  <h2 class="page-title">
    <REditable ref="editable" v-model="title" label="Title" :maxlength="80" />
  </h2>
  <RButton size="sm" @click="editable?.edit()">
    Rename
  </RButton>
</template>
