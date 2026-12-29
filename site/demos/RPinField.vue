<script setup lang="ts">
import { RPinField } from "@roku-ui/vue";
import { nextTick, ref, useTemplateRef } from "vue";

const code = ref("");
const wrong = ref(false);
const checking = ref(false);
const field = useTemplateRef("field");

async function verify(entered: string): Promise<void> {
  checking.value = true;
  // Ask the server here. In this example the code is 123456.
  await new Promise((resolve) => setTimeout(resolve, 600));
  checking.value = false;
  wrong.value = entered !== "123456";
  if (wrong.value) {
    code.value = "";
    await nextTick();
    field.value?.focus();
  }
}
</script>

<template>
  <div class="field">
    <span class="field__label">Code from your authenticator</span>
    <RPinField
      ref="field"
      v-model="code"
      label="Code from your authenticator"
      :disabled="checking"
      :aria-invalid="wrong"
      @complete="verify"
    />
    <span v-if="wrong" class="field__hint field__hint--danger">That code is not right.</span>
  </div>
</template>
