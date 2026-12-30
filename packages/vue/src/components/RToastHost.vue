<script setup lang="ts">
// Renders the toasts shown through useToast(). Mount it once, near the root
// of the app. Renders .toast-host and .toast (components.css).
import { toastClass } from "@roku-ui/core";
import { onBeforeUnmount } from "vue";
import { useToast } from "../composables/toast";
import { IconGlyph } from "../utils/icon";

withDefaults(
  defineProps<{
    /** Which edge of the window the toasts appear at. */
    position?: "top" | "bottom";
  }>(),
  {
    position: "top",
  },
);

const { toasts, dismiss, hold, release, releaseAll } = useToast();
onBeforeUnmount(releaseAll);
</script>

<template>
  <Teleport to="body">
    <div
      class="toast-host"
      :class="{ 'toast-host--bottom': position === 'bottom' }"
      role="status"
      aria-live="polite"
      aria-atomic="false"
    >
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          :class="toastClass(toast)"
          :role="toast.tone === 'danger' ? 'alert' : undefined"
          @click="dismiss(toast.id)"
          @pointerenter="hold(toast.id, 'pointer')"
          @pointerleave="release(toast.id, 'pointer')"
          @focusin="hold(toast.id, 'focus')"
          @focusout="release(toast.id, 'focus')"
        >
          <span v-if="toast.loading" class="spinner" aria-hidden="true" />
          <IconGlyph v-else-if="toast.icon" class="toast__icon" :icon="toast.icon" />
          <span class="toast__text">
            <span class="toast__message">{{ toast.message }}</span>
            <span v-if="toast.description" class="toast__description">{{ toast.description }}</span>
          </span>
          <button
            v-if="toast.action"
            type="button"
            class="toast__action"
            @click.stop="
              toast.action.onSelect();
              dismiss(toast.id);
            "
          >
            {{ toast.action.label }}
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
