# RSwitch

On or off, taking effect at once: a setting. For a choice that is submitted with a form,
use a checkbox.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RSwitch } from '@roku-ui/vue'
import { ref } from 'vue'

const notifications = ref(true)
</script>

<template>
  <div class="form-row w-full">
    <div class="form-row__text">
      <p class="form-row__label">
        Notifications
      </p>
      <p class="form-row__hint">
        When an import finishes.
      </p>
    </div>
    <RSwitch v-model="notifications" label="Notifications" />
  </div>
</template>
```
<!-- demo:end -->

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` | `string` |  | The accessible name. Leave out only when the switch sits inside a `<label>` that names it. |
| `disabled` | `boolean` |  | It cannot be changed now. |
| `v-model` (required) | `boolean` |  | Whether it is on. |
<!-- api:end -->
