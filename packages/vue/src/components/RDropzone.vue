<script setup lang="ts">
// Where files are dropped, or chosen: an area that takes a drop from the
// desktop and opens the file picker on a press. It hands the files over and
// keeps none: uploading and listing them is the app's.
// Renders .dropzone (components.css).
//
// Files that do not match `accept` are left out of a drop, as the picker
// already leaves them out; `rejected` says which.
import { ref } from "vue";

const props = defineProps<{
  /** What the files are for, in the user's language: the accessible name of the picker. */
  label: string;
  /** The kinds of file taken, as for `<input type="file">`: `audio/*`, `.json,.png`. */
  accept?: string;
  /** More than one file at a time. */
  multiple?: boolean;
  /** Nothing can be added now. */
  disabled?: boolean;
}>();

const emit = defineEmits<{
  /** Files were dropped or chosen: the ones that match `accept`. */
  files: [files: File[]];
  /** A drop held files that do not match `accept`: those files. */
  rejected: [files: File[]];
}>();

defineSlots<{
  /** What the area says: an icon, a line of text. It is told whether files are held over it. */
  default?: (props: { over: boolean }) => unknown;
}>();

const over = ref(false);
// dragenter and dragleave also fire for every child crossed.
let depth = 0;

function matches(file: File): boolean {
  const kinds = (props.accept ?? "")
    .split(",")
    .map((kind) => kind.trim().toLowerCase())
    .filter(Boolean);
  if (kinds.length === 0) {
    return true;
  }
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return kinds.some((kind) => {
    if (kind.startsWith(".")) {
      return name.endsWith(kind);
    }
    return kind.endsWith("/*") ? type.startsWith(kind.slice(0, -1)) : type === kind;
  });
}

function take(list: FileList | null | undefined): void {
  const all = [...(list ?? [])];
  const taken = all.filter((file) => matches(file));
  const rejected = all.filter((file) => !matches(file));
  if (rejected.length > 0) {
    emit("rejected", rejected);
  }
  if (taken.length > 0) {
    emit("files", props.multiple ? taken : taken.slice(0, 1));
  }
}

function onChange(event: Event): void {
  const input = event.target as HTMLInputElement;
  take(input.files);
  // The same file can be chosen again.
  input.value = "";
}

/** Files are held over it: they can be dropped here. */
function onOver(event: DragEvent): boolean {
  if (props.disabled || !event.dataTransfer?.types.includes("Files")) {
    return false;
  }
  event.preventDefault();
  return true;
}

function onEnter(event: DragEvent): void {
  if (onOver(event)) {
    depth++;
    over.value = true;
  }
}

function onLeave(): void {
  depth = Math.max(0, depth - 1);
  over.value = depth > 0;
}

function onDrop(event: DragEvent): void {
  depth = 0;
  over.value = false;
  if (props.disabled) {
    return;
  }
  event.preventDefault();
  take(event.dataTransfer?.files);
}
</script>

<template>
  <label
    class="dropzone"
    :class="{ 'is-over': over, 'is-disabled': disabled }"
    @dragenter="onEnter"
    @dragover="onOver"
    @dragleave="onLeave"
    @drop="onDrop"
  >
    <input
      class="sr-only"
      type="file"
      :aria-label="label"
      :accept="accept"
      :multiple="multiple"
      :disabled="disabled"
      @change="onChange"
    />
    <slot :over="over" />
  </label>
</template>
