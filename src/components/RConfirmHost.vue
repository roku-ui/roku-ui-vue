<script setup lang="ts">
// Renders the question asked through useConfirm(). Mount it once, near the
// root of the app. The library carries no text of its own, so the two default
// button labels are given here, in the user's language.
import type { ActiveConfirm } from '../composables/confirm'
import { computed, shallowRef, watch } from 'vue'
import { useConfirm } from '../composables/confirm'
import RDialog from './RDialog.vue'

defineProps<{
  /** Default label of the button that goes ahead: "Confirm", "确定". */
  confirmLabel: string
  /** Default label of the button that backs out: "Cancel", "取消". */
  cancelLabel: string
}>()

const { active, accept, cancel } = useConfirm()

// What the dialog shows. It outlives `active` so the text stays while the dialog fades out.
const shown = shallowRef<ActiveConfirm | null>(active.value)
watch(active, (value) => {
  if (value) {
    shown.value = value
  }
})

const open = computed({
  get: () => active.value !== null,
  set: (value) => {
    if (!value) {
      cancel()
    }
  },
})
</script>

<template>
  <RDialog
    v-model:open="open"
    :title="shown?.title ?? ''"
    size="sm"
    role="alertdialog"
  >
    <p
      v-if="shown?.message"
      class="dialog__text"
    >
      {{ shown.message }}
    </p>
    <template #footer>
      <!-- A destructive action starts on cancel, so a stray Enter deletes nothing. -->
      <button
        type="button"
        class="btn btn--ghost"
        :data-autofocus="shown?.danger ? '' : undefined"
        @click="cancel"
      >
        {{ shown?.cancelLabel ?? cancelLabel }}
      </button>
      <button
        type="button"
        class="btn"
        :class="shown?.danger ? 'btn--danger' : 'btn--primary'"
        :data-autofocus="shown?.danger ? undefined : ''"
        @click="accept"
      >
        {{ shown?.confirmLabel ?? confirmLabel }}
      </button>
    </template>
  </RDialog>
</template>
