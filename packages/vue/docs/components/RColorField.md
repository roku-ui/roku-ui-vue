# RColorField

A colour as text, with a swatch that opens the colour picker of the system: the accent of a
theme, the colour of a label.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RColorField } from "@roku-ui/vue";
import { ref } from "vue";

const accent = ref("#4f8fe6");
const label = ref("");
</script>

<template>
  <RColorField v-model="accent" label="Accent" class="w-36" />
  <RColorField v-model="label" label="Label" placeholder="None" class="w-36" />
  <span class="flex items-center gap-2">
    <span class="swatch" :style="{ background: accent }" aria-hidden="true" />
    Preview
  </span>
</template>
```
<!-- demo:end -->

## Notes

- `v-model` is `#rrggbb`, or empty for none. `1f2937` and `#abc` are taken and written out
  in full; what is no colour is dropped when the field is left.
- There is no alpha: the picker of the browser has none.
- For one of a few fixed colours do not use this: offer them as buttons with a `.swatch`.
- `class` and `style` go to the box; every other attribute and every listener goes to the
  text `<input>`.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the colour is for, for a screen reader: "Accent". Both the field and the swatch carry it. |
| `placeholder` | `string` |  | Shown while the field is empty. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. |
| `disabled` | `boolean` |  | Nothing can be entered now. |
| `v-model` (required) | `string` |  | The colour, as `#rrggbb`. Empty means none. |
<!-- api:end -->
