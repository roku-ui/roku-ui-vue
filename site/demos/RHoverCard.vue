<script setup lang="ts">
import { RAvatar, RHoverCard } from '@roku-ui/vue'
</script>

<template>
  <p>
    Added by
    <RHoverCard>
      <a class="text-link" href="#ana">Ana</a>
      <template #card>
        <div class="flex gap-3 w-56">
          <RAvatar label="Ana" round aria-hidden="true" />
          <div>
            <p class="font-medium">
              Ana Lima
            </p>
            <p class="text-3 text-xs">
              42 playlists, since 2024
            </p>
          </div>
        </div>
      </template>
    </RHoverCard>
  </p>
</template>
