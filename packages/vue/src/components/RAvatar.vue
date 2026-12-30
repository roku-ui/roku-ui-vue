<script setup lang="ts">
// The picture of a person or a thing, with its first letter while there is no
// picture or when it fails to load. For letters or an icon alone, a bare
// .avatar is enough. Renders .avatar (components.css).
import { computed, onMounted, ref, watch } from "vue";

const props = withDefaults(
  defineProps<{
    /** The name of the person or the thing: what a screen reader says, and where the letter comes from. With the name written beside it, add `aria-hidden="true"`. */
    label: string;
    /** Address of the picture. */
    src?: string | null;
    /** `sm` in a row or beside small text, `lg` at the head of a page. */
    size?: "sm" | "md" | "lg";
    /** A circle: for a person, where the app tells people from things by shape. */
    round?: boolean;
  }>(),
  {
    size: "md",
  },
);

defineSlots<{
  /** What shows without a picture, in place of the letter: an icon. */
  default?: () => unknown;
}>();

const image = ref<HTMLImageElement>();
const failed = ref(false);
const letter = computed(() => [...props.label.trim()][0] ?? "");

watch(
  () => props.src,
  () => {
    failed.value = false;
  },
);

// In a page drawn on a server the picture may have failed before anything listened.
onMounted(() => {
  const el = image.value;
  if (el?.complete && el.naturalWidth === 0 && el.currentSrc) {
    failed.value = true;
  }
});
</script>

<template>
  <span
    class="avatar"
    :class="{ 'avatar--sm': size === 'sm', 'avatar--lg': size === 'lg', 'avatar--round': round }"
    role="img"
    :aria-label="label"
  >
    <img v-if="src && !failed" ref="image" :src="src" alt="" @error="failed = true" />
    <slot v-else>{{ letter }}</slot>
  </span>
</template>
