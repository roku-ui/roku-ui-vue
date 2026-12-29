# RPinField

A code of a known length, one box a character: the code of a second factor, a pairing code.

## Example

<!-- demo:start -->
```vue
<script setup lang="ts">
import { RPinField } from "@roku-ui/vue";
import { nextTick, ref, useTemplateRef } from "vue";

const code = ref("");
const wrong = ref(false);
const checking = ref(false);
const field = useTemplateRef("field");

async function verify(entered: string): Promise<void> {
  checking.value = true;
  // Ask the server here. In this example the code is 123456.
  await new Promise((resolve) => setTimeout(resolve, 600));
  checking.value = false;
  wrong.value = entered !== "123456";
  if (wrong.value) {
    code.value = "";
    await nextTick();
    field.value?.focus();
  }
}
</script>

<template>
  <div class="field">
    <span class="field__label">Code from your authenticator</span>
    <RPinField
      ref="field"
      v-model="code"
      label="Code from your authenticator"
      :disabled="checking"
      :aria-invalid="wrong"
      @complete="verify"
    />
    <span v-if="wrong" class="field__hint field__hint--danger">That code is not right.</span>
  </div>
</template>
```
<!-- demo:end -->

## Notes

- It is one `<input>` under the boxes, not one for each: pasting the whole code, the code
  the phone offers from a message (`autocomplete="one-time-code"`), Backspace and a screen
  reader work as in any field.
- `complete` is emitted when the last character is entered: check the code there, with no
  button to press. Turn `disabled` on while it is checked.
- After a wrong code, empty it, set `aria-invalid`, and call `focus()` on a template ref.
- Digits only, unless `letters` is set; spaces and dashes in a pasted code are dropped.
- Not for a secret that is kept (an API key): that is `RSecretField`.

## API

<!-- api:start -->
### Props

| Prop | Type | Default | Use |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the code is, for a screen reader: "Code from your authenticator". |
| `length` | `number` | `6` | How many characters it has. |
| `letters` | `boolean` |  | Letters are taken too, not only digits. |
| `masked` | `boolean` |  | Draw dots in place of the characters. |
| `disabled` | `boolean` |  | Nothing can be entered now: the code is being checked. |
| `v-model` (required) | `string` |  | The characters entered so far. |

### Events

| Event | Payload | When |
| --- | --- | --- |
| `complete` | `[code: string]` | The last character was entered. Check the code here, with no button to press. |
<!-- api:end -->
