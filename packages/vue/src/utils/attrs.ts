// Where the attributes given to a component that wraps a control go, the same
// for <RSelect>, <RMultiSelect>, <RCombobox> and <RSecretField>: `class` and
// `style` size the box; everything else (`id`, `name`, `aria-*`, `data-*`, and
// listeners such as `onClick`) goes to the control, the <input> or the button,
// which a <label for>, a form or a test addresses. A component using it sets
// `inheritAttrs: false`.
import type { ComputedRef } from "vue";
import { computed, useAttrs } from "vue";

export interface ControlAttrs {
  /** `class` and `style`, for the outer element. */
  box: ComputedRef<Record<string, unknown>>;
  /** Every other attribute and listener, for the control. */
  control: ComputedRef<Record<string, unknown>>;
}

export function useControlAttrs(): ControlAttrs {
  const attrs = useAttrs();
  const box = computed(() => ({ class: attrs.class, style: attrs.style }));
  const control = computed(() => {
    const { class: _class, style: _style, ...rest } = attrs;
    return rest;
  });
  return { box, control };
}
