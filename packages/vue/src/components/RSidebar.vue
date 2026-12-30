<script setup lang="ts">
// The sidebar of a .shell. At 768px and above it is the column beside the
// panel; below, it is hidden and opens as a drawer from the left when a page
// asks for it: a button with .shell__menu at the start of the .page-header
// calls `useSidebar().show()`. Its content is written once, in the slot: it is
// the same element in both, so what it holds keeps its state (a scroll
// position, the open branches of a tree).
//
// As a drawer it is a modal: focus moves inside (to the current page's link
// when there is one), Tab stays there, Esc, a press on the scrim or a click on
// a link inside closes it, and focus goes back to the button. When the window
// grows past 768px it closes by itself. Renders aside.shell__side, and
// .shell__scrim while the drawer is open (components.css). With a `header` or a
// `footer` those rows stay, and what is between them scrolls.
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { focusableIn } from "../composables/focus";
import { useMediaQuery } from "../composables/media";
import { useSidebar } from "../composables/sidebar";
import { vTooltip } from "../composables/tooltip";
import { useModal } from "../utils/modal";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** What the sidebar is, for a screen reader: "Navigation". It names the column and the drawer. */
    label: string;
    /** Name of the close button at the top of the drawer, in the user's language. Without it there is no close button; Esc and the scrim still close it. */
    closeLabel?: string;
    /** Whether the drawer is open. Leave it out in an app: the sidebar then uses the app's one drawer, `useSidebar()`, which a button in any page can open. */
    open?: boolean;
  }>(),
  {
    open: undefined,
  },
);

const emit = defineEmits<{
  /** The drawer opened or closed; only with `v-model:open`. */
  "update:open": [open: boolean];
}>();

const slots = defineSlots<{
  /** The content: links under .group-label headings, a tree. A click on a link closes the drawer; call `close` for anything else that should (a button that changes the view). */
  default?: (props: { close: () => void }) => unknown;
  /** One row that stays at the top while the content scrolls: the name of the app, a switcher. As tall as a .page-header. */
  header?: (props: { close: () => void }) => unknown;
  /** One row that stays at the bottom: the account, the settings, the scheme. */
  footer?: (props: { close: () => void }) => unknown;
}>();

/** Where focus starts in the drawer: the current page's link, else the first thing past the close button. */
function firstStop(side: HTMLElement): HTMLElement {
  const current = side.querySelector<HTMLElement>('[aria-current="page"]');
  if (current) {
    return current;
  }
  const stops = focusableIn(side);
  return stops.find((el) => !el.classList.contains("shell__close")) ?? stops[0] ?? side;
}

/** Rows that stay, with the content scrolling between them. */
const pinned = computed(() => !!slots.header || !!slots.footer);

const shared = useSidebar();
const open = computed({
  get: () => props.open ?? shared.open.value,
  set: (value: boolean) => {
    if (props.open === undefined) {
      shared.open.value = value;
    } else {
      emit("update:open", value);
    }
  },
});

function close(): void {
  open.value = false;
}
const wide = useMediaQuery("(min-width: 768px)");
const side = ref<HTMLElement | null>(null);

/** The drawer is showing: open, on a narrow screen. */
const drawer = computed(() => open.value && !wide.value);

// There is no drawer on a wide screen: asked for there, or left open when the
// window grows, it closes, so no scrim or focus trap stays behind.
watch(
  [open, wide],
  () => {
    if (open.value && wide.value) {
      close();
    }
  },
  { immediate: true, flush: "sync" },
);

// The app's one drawer outlives this sidebar: the next one would start open.
onBeforeUnmount(() => {
  if (props.open === undefined) {
    close();
  }
});

const { onKeydown: trapTab } = useModal(drawer, side, {
  initialFocus: () => side.value && firstStop(side.value),
});

function onKeydown(event: KeyboardEvent): void {
  if (!drawer.value) {
    return;
  }
  if (event.key === "Escape") {
    event.stopPropagation();
    event.preventDefault();
    close();
    return;
  }
  trapTab(event);
}

function onClick(event: MouseEvent): void {
  if (!drawer.value || event.ctrlKey || event.metaKey || event.shiftKey) {
    return;
  }
  const link = (event.target as Element | null)?.closest?.("a[href]");
  if (link && side.value?.contains(link)) {
    close();
  }
}
</script>

<template>
  <Transition name="overlay">
    <div v-if="drawer" class="shell__scrim" @mousedown.prevent="close" />
  </Transition>
  <aside
    ref="side"
    v-bind="$attrs"
    class="shell__side"
    :class="{ 'is-open': drawer, 'shell__side--pinned': pinned }"
    :aria-label="label"
    :role="drawer ? 'dialog' : undefined"
    :aria-modal="drawer ? 'true' : undefined"
    :tabindex="drawer ? -1 : undefined"
    @keydown="onKeydown"
    @click="onClick"
  >
    <div v-if="$slots.header" class="shell__head">
      <slot name="header" :close="close" />
      <button
        v-if="drawer && closeLabel"
        v-tooltip="closeLabel"
        type="button"
        class="icon-btn shell__close"
        :aria-label="closeLabel"
        @click="close"
      >
        <span class="ri ri-x" aria-hidden="true" />
      </button>
    </div>
    <button
      v-else-if="drawer && closeLabel"
      v-tooltip="closeLabel"
      type="button"
      class="icon-btn shell__close"
      :aria-label="closeLabel"
      @click="close"
    >
      <span class="ri ri-x" aria-hidden="true" />
    </button>
    <div v-if="pinned" class="shell__scroll">
      <slot :close="close" />
    </div>
    <slot v-else :close="close" />
    <div v-if="$slots.footer" class="shell__foot">
      <slot name="footer" :close="close" />
    </div>
  </aside>
</template>
