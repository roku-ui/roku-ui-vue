<script setup lang="ts">
import { RButton, useConfirm, useToast } from "@roku-ui/vue";

const { confirm, prompt } = useConfirm();
const toast = useToast();

async function publish(): Promise<void> {
  const yes = await confirm({
    title: "Publish this playlist?",
    message: "Anyone with the link can listen.",
    confirmLabel: "Publish",
  });
  if (yes) {
    toast.show("Published");
  }
}

async function remove(): Promise<void> {
  const yes = await confirm({
    title: "Delete this playlist?",
    message: "Its tracks stay in the library.",
    confirmLabel: "Delete",
    danger: true,
    // The dialog stays until it is done.
    action: () => new Promise((resolve) => setTimeout(resolve, 1000)),
  });
  if (yes) {
    toast.show("Deleted");
  }
}

async function rename(): Promise<void> {
  const name = await prompt({
    title: "Rename this playlist",
    label: "Name",
    value: "Road trip",
    confirmLabel: "Rename",
  });
  if (name !== null) {
    toast.show(`Renamed to ${name}`);
  }
}
</script>

<template>
  <RButton @click="publish"> Publish </RButton>
  <RButton @click="rename"> Rename </RButton>
  <RButton variant="danger" @click="remove"> Delete </RButton>
</template>
