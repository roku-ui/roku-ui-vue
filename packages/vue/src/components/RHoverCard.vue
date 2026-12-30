<script setup lang="ts">
// More about a name or a link, in a card that shows when the pointer rests on
// it or the keyboard reaches it: who a user is, what a model costs. The pointer
// can go into the card. A finger has no hover, so the card holds nothing that
// is not also behind the link. For a few words use v-tooltip; for something to
// press or fill in, <RPopover>. Renders a .popover placed against the link
// (components.css).
import { onBeforeUnmount, ref, useId, watch } from "vue";
import { useAnchored } from "../composables/anchored";

const props = withDefaults(
  defineProps<{
    /** Which edge of the link the card lines up with. */
    align?: "start" | "end";
    /** Milliseconds the pointer rests on the link before the card shows. */
    delay?: number;
  }>(),
  {
    align: "start",
    delay: 400,
  },
);

defineSlots<{
  /** What the card is about: a link, a name. */
  default: () => unknown;
  /** What the card holds. It is drawn only while it shows, so it can load what it needs then. */
  card: () => unknown;
}>();

/** Whether the card is showing. Optional: without it the card keeps its own state. */
const open = defineModel<boolean>("open", { default: false });

/** Long enough to cross the gap between the link and the card. */
const linger = 150;

const id = useId();
const root = ref<HTMLElement>();
const layer = ref<HTMLElement>();
const { style } = useAnchored(open, root, layer, { align: () => props.align });
let timer: ReturnType<typeof setTimeout> | undefined;

function later(show: boolean, wait: number): void {
  clearTimeout(timer);
  timer = setTimeout(() => {
    open.value = show;
  }, wait);
}

function onEnter(event: PointerEvent): void {
  if (event.pointerType !== "touch") {
    later(true, open.value ? 0 : props.delay);
  }
}

function onLeave(event: PointerEvent): void {
  if (event.pointerType !== "touch") {
    later(false, linger);
  }
}

function onFocusin(event: FocusEvent): void {
  if ((event.target as Element).matches(":focus-visible")) {
    later(true, 0);
  }
}

/** The link was pressed, or left with the keyboard. */
function close(): void {
  clearTimeout(timer);
  open.value = false;
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    // Inside a dialog, only the card closes.
    event.preventDefault();
    event.stopPropagation();
    close();
  }
}

watch(
  open,
  (on, _before, onCleanup) => {
    if (on && typeof document !== "undefined") {
      document.addEventListener("keydown", onKeydown, true);
      onCleanup(() => document.removeEventListener("keydown", onKeydown, true));
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <span
    ref="root"
    class="anchor"
    :aria-describedby="open ? id : undefined"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
    @focusin="onFocusin"
    @focusout="close"
    @click="close"
  >
    <slot />
    <Teleport to="body">
      <Transition name="menu">
        <div
          v-if="open"
          :id="id"
          ref="layer"
          class="popover floating hover-card"
          :style="style"
          @pointerenter="onEnter"
          @pointerleave="onLeave"
          @click.stop
        >
          <slot name="card" />
        </div>
      </Transition>
    </Teleport>
  </span>
</template>
