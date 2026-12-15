# RSecretField

A field for a secret the page writes and never reads: an API key, a token, the password
of a service. What is typed is hidden, and what is already kept never comes back to the
page: the field only says that there is one. Use it instead of an
`<input type="password">`, which a password manager fills with the password of the site.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RButton, RSecretField } from '@roku-ui/vue'
import { computed, ref } from 'vue'

// The page knows whether a key is kept, never the key.
const stored = ref(true)
const key = ref('')

const hint = computed(() => {
  if (key.value) {
    return 'Not saved yet'
  }
  return stored.value ? 'Kept on this machine' : 'No key yet'
})

function save(): void {
  // Send `key` to the server here; it answers with where the key is kept, not the key.
  stored.value = true
  key.value = ''
}
</script>

<template>
  <div class="panel w-full px-4 py-1">
    <div class="form-row">
      <div class="form-row__text">
        <p class="form-row__label">
          API key
        </p>
        <p class="form-row__hint">
          {{ hint }}
        </p>
      </div>
      <div class="form-row__control">
        <RSecretField
          v-model="key"
          label="API key"
          :stored="stored"
          reveal-label="Show the key"
          clear-label="Remove the key"
          class="w-64"
          @clear="stored = false"
        />
        <RButton variant="primary" :disabled="!key" @click="save">
          Save
        </RButton>
      </div>
    </div>
  </div>
</template>
```
<!-- demo:end -->

## Notes

- `v-model` is the secret being entered. Empty means "leave the kept one as it is": send
  it only when it is not empty, and empty it once it is sent.
- There is no prop for the kept secret. The server tells the page where the secret comes
  from (kept, an environment variable, none), and the page says that in a hint beside the
  field; `stored` puts a row of dots in the empty field.
- It draws no text of its own. `revealLabel` adds the button that shows what is being
  typed, for checking a pasted key; `clearLabel` adds the button that removes the kept
  secret, which emits `clear` and changes nothing by itself. One of them shows at a time:
  reveal while there is text, clear while the field is empty and a secret is kept.
- A `placeholder` replaces the dots: the end of the kept key (`…a1b2`) when the server
  gives one, or the name of the environment variable it is read from.
- `class` and `style` go to the box (give it a width with `class="w-72"`); every other
  attribute (`name`, `id, `aria-invalid`) and every listener goes to the `<input>`, as on
  `RSelect` and `RMultiSelect`.
- `label` is read by a screen reader; it is not drawn.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the secret is, for a screen reader: "API key". |
| `placeholder` | `string` |  | Shown while the field is empty. With `stored` and none given, a row of dots. |
| `stored` | `boolean` |  | A secret is kept already. The page does not hold it: this only says so. |
| `revealLabel` | `string` |  | Names the button that shows what is being typed; without it there is none. |
| `clearLabel` | `string` |  | Names the button that removes the kept secret; without it there is none. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | `sm` fits a toolbar or the heading row of a card; `lg` a form that stands alone. |
| `disabled` | `boolean` |  | Nothing can be entered now. |
| `v-model` (required) | `string` |  | The secret being entered. Empty means the kept one stays as it is. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `clear` | `[]` | The button that removes the kept secret was pressed. |
<!-- api:end -->
