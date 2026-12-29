<script setup lang="ts">
// A long text cut to a few lines, with a button that shows the rest: a
// description, a comment, a note. The button is there only when something is
// cut. For one line, cut it with an ellipsis. Renders .clamp (components.css).
import { nextTick, onMounted, ref, useId, watch } from "vue";
import { useResize } from "../utils/resize";

const props = withDefaults(
  defineProps<{
    /** Text of the button that shows the rest: "Show more". */
    moreLabel: string;
    /** Text of the button that cuts it again: "Show less". Without it the text stays open. */
    lessLabel?: string;
    /** How many lines show. */
    lines?: number;
  }>(),
  {
    lines: 3,
  },
);

defineSlots<{
  /** The text. */
  default: () => unknown;
}>();

/** Whether all of it shows. Optional: without it the text keeps its own state. */
const open = defineModel<boolean>("open", { default: false });

const id = useId();
const box = ref<HTMLElement>();
const inner = ref<HTMLElement>();
const cut = ref(false);

/** Whether something is out of sight. Nothing is while it is open: then what was last measured stands. */
function measure(): void {
  if (box.value && !open.value) {
    // A pixel of rounding is not a line.
    cut.value = box.value.scrollHeight > box.value.clientHeight + 1;
  }
}

onMounted(measure);
watch([() => props.lines, open], () => void nextTick(measure));
// Another width breaks the lines elsewhere, and the text may change.
useResize(() => [inner.value], measure);
</script>

<template>
  <div class="clamp">
    <div
      :id="id"
      ref="box"
      class="clamp__text"
      :class="{ 'is-open': open }"
      :style="{ '--clamp-lines': lines }"
    >
      <div ref="inner">
        <slot />
      </div>
    </div>
    <button
      v-if="cut && (!open || lessLabel)"
      type="button"
      class="text-link clamp__more"
      :aria-expanded="open"
      :aria-controls="id"
      @click="open = !open"
    >
      {{ open ? lessLabel : moreLabel }}
    </button>
  </div>
</template>
