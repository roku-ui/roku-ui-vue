<script setup lang="ts">
import { RButton, useToast } from "@roku-ui/vue";
import { ref } from "vue";

const toast = useToast();
const volume = ref(40);

function louder(): void {
  volume.value = volume.value >= 100 ? 0 : volume.value + 20;
  // The same key: each press replaces the toast instead of stacking another.
  toast.show({ message: `Volume ${volume.value}%`, key: "volume" });
}

function upload(): void {
  // It stays while it loads; the toast with the same key takes its place.
  toast.show({ message: "Uploading", loading: true, key: "upload" });
  setTimeout(
    () =>
      toast.show({
        message: "Uploaded",
        description: "night-drive.flac, 24 MB",
        tone: "success",
        icon: "i-jannchie-check",
        key: "upload",
      }),
    1500,
  );
}

function remove(): void {
  toast.show({
    message: "Moved to trash",
    icon: "i-jannchie-trash",
    action: { label: "Undo", onSelect: () => toast.show("Restored") },
  });
}
</script>

<template>
  <RButton @click="toast.show('Saved')"> Saved </RButton>
  <RButton
    @click="
      toast.show({ message: 'Upload failed', tone: 'danger', icon: 'i-jannchie-alert-circle' })
    "
  >
    Failed
  </RButton>
  <RButton @click="upload"> Upload </RButton>
  <RButton @click="louder"> Volume </RButton>
  <RButton @click="remove"> With undo </RButton>
</template>
