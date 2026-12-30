<script setup lang="ts">
// A bar on the boundary between two columns, dragged to resize one of them:
// the sidebar of a .shell, a detail pane. It takes no room of its own. The
// width is the model, in pixels; the app applies it (for a shell, as the
// --sidebar-w of the .shell). Renders .resize-handle (components.css).
//
// A double click returns to the default width. From the keyboard: the arrow
// keys move by 16px (64px with Shift), Home and End go to the limits, Enter
// returns to the default width.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

const props = withDefaults(
  defineProps<{
    /** What it resizes, for a screen reader: "Sidebar width". */
    label: string;
    /** The narrowest the column gets, in pixels. */
    min: number;
    /** The widest the column gets, in pixels. A function is asked each time it matters, for a limit that depends on the window. */
    max: number | (() => number);
    /** Which side of the handle the resized column is on: `start` for a sidebar before it, `end` for a pane after it. */
    side?: "start" | "end";
    /** The width a double click or Enter returns to: `null` gives the column back the width the styles give it. Left out, it is the width the model starts with. */
    defaultWidth?: number | null;
    /** How close to the default width, in pixels, a drag has to come to land on it. */
    snap?: number;
    /** How much wider the column gets for each pixel the edge moves: 2 for a column centred on the page, which grows on both sides at once. */
    scale?: number;
    /** A second handle for a column that already has one, at its other edge: for the pointer only, with no tab stop and nothing said to a screen reader. */
    mirror?: boolean;
    /** The column itself, measured while the model is `null`. Left out, it is the element beside the handle, on its `side`. */
    column?: () => HTMLElement | null | undefined;
    /** localStorage key the width is remembered under. Without it the width lasts until the page is reloaded. */
    storageKey?: string;
  }>(),
  {
    side: "start",
    defaultWidth: undefined,
    scale: 1,
  },
);

const emit = defineEmits<{
  /** The edge was let go, or moved by a key: the width to keep. While it is dragged only the model moves. */
  change: [width: number | null];
}>();

/** The width of the column, in pixels. `null` means it has the width the styles give it. */
const model = defineModel<number | null>({ required: true });

const keyStep = 16;
const bigKeyStep = 64;
const initial = model.value;
const root = ref<HTMLElement>();
const dragging = ref(false);
const snapped = ref(false);
// The width the styles give the column, for a screen reader while the model is null.
const measured = ref<number>();
let startX = 0;
let startWidth = 0;
let moved = false;

const home = computed(() => (props.defaultWidth === undefined ? initial : props.defaultWidth));
const said = computed(() => Math.round(model.value ?? measured.value ?? props.min));

function limit(): number {
  return Math.max(props.min, typeof props.max === "function" ? props.max() : props.max);
}

function clamp(width: number): number {
  return Math.round(Math.min(limit(), Math.max(props.min, width)));
}

function measure(): void {
  const beside =
    props.side === "start" ? root.value?.previousElementSibling : root.value?.nextElementSibling;
  measured.value = (props.column ? props.column() : beside)?.getBoundingClientRect().width;
}

onMounted(measure);

// The model is the app's: it holds the new width only once the app has taken
// it. What was last asked for is kept here, so that a second key press in the
// same moment starts from the first, and the width is remembered right away.
let latest = model.value;
watch(model, (width) => {
  latest = width;
});

function resize(width: number | null): void {
  latest = width === null ? null : clamp(width);
  model.value = latest;
}

/** The width to move from: the column's own, measured, while it has no other. */
function current(): number {
  if (latest !== null) {
    return latest;
  }
  measure();
  return measured.value ?? props.min;
}

function remember(): void {
  if (!props.storageKey) {
    return;
  }
  try {
    if (latest === null) {
      localStorage.removeItem(props.storageKey);
    } else {
      localStorage.setItem(props.storageKey, String(latest));
    }
  } catch {
    // No storage (private mode): the width lasts for this visit.
  }
}

function restore(): void {
  if (!props.storageKey || typeof localStorage === "undefined") {
    return;
  }
  try {
    const stored = Number.parseFloat(localStorage.getItem(props.storageKey) ?? "");
    if (Number.isFinite(stored)) {
      resize(stored);
    }
  } catch {
    // As above.
  }
}

// Before the first render, so the column does not jump after it.
restore();

function onPointerdown(event: PointerEvent): void {
  if (event.button !== 0) {
    return;
  }
  // Keeps the drag from selecting the text it passes over.
  event.preventDefault();
  const handle = event.currentTarget as HTMLElement;
  handle.setPointerCapture?.(event.pointerId);
  dragging.value = true;
  moved = false;
  startX = event.clientX;
  startWidth = current();
  // The cursor stays wherever the pointer strays, and a frame under it does not take the moves.
  document.documentElement.classList.add("is-resizing");
}

function onPointermove(event: PointerEvent): void {
  if (!dragging.value) {
    return;
  }
  const distance = (event.clientX - startX) * props.scale;
  moved ||= distance !== 0;
  const width = clamp(startWidth + (props.side === "start" ? distance : -distance));
  snapped.value =
    moved &&
    props.snap !== undefined &&
    home.value !== null &&
    Math.abs(width - home.value) <= props.snap;
  resize(snapped.value ? home.value : width);
}

function release(): void {
  dragging.value = false;
  snapped.value = false;
  document.documentElement.classList.remove("is-resizing");
}

function onPointerup(): void {
  if (!dragging.value) {
    return;
  }
  release();
  if (moved) {
    remember();
    emit("change", latest);
  }
}

onBeforeUnmount(() => {
  if (dragging.value) {
    release();
  }
});

function set(width: number | null): void {
  resize(width);
  remember();
  emit("change", latest);
}

function onKeydown(event: KeyboardEvent): void {
  const outwards = props.side === "start" ? "ArrowRight" : "ArrowLeft";
  // A key does not snap: a step shorter than the pull would never leave the default.
  switch (event.key) {
    case "ArrowLeft":
    case "ArrowRight": {
      const step = event.shiftKey ? bigKeyStep : keyStep;
      set(current() + (event.key === outwards ? step : -step));
      break;
    }
    case "Home": {
      set(props.min);
      break;
    }
    case "End": {
      set(limit());
      break;
    }
    case "Enter": {
      set(home.value);
      break;
    }
    default: {
      return;
    }
  }
  event.preventDefault();
}
</script>

<template>
  <div
    ref="root"
    class="resize-handle"
    :class="{ 'is-active': dragging, 'is-snapped': snapped }"
    :role="mirror ? undefined : 'separator'"
    :aria-hidden="mirror || undefined"
    :aria-orientation="mirror ? undefined : 'vertical'"
    :tabindex="mirror ? undefined : 0"
    :aria-label="mirror ? undefined : label"
    :aria-valuenow="mirror ? undefined : said"
    :aria-valuemin="mirror ? undefined : min"
    :aria-valuemax="mirror ? undefined : Math.round(limit())"
    @focus="measure"
    @pointerdown="onPointerdown"
    @pointermove="onPointermove"
    @pointerup="onPointerup"
    @pointercancel="onPointerup"
    @dblclick="set(home)"
    @keydown="onKeydown"
  />
</template>
