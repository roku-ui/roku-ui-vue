import type { Tooltip } from "@roku-ui/core";
import type { ObjectDirective } from "vue";
import { attachTooltip } from "@roku-ui/core";

const tooltips = new WeakMap<HTMLElement, Tooltip>();

/**
 * A directive: `v-tooltip="'Refresh'"` shows a small label by a control when
 * the pointer rests on it or the keyboard reaches it, in place of the
 * browser's own `title`. Import it as `vTooltip` in `<script setup>` and it is
 * ready to use. An empty value shows nothing. It names nothing for a screen
 * reader when the text repeats the control's `aria-label`; <RButton> already
 * uses it for its `label`.
 */
export const vTooltip: ObjectDirective<HTMLElement, string | null | undefined> = {
  mounted(el, { value }) {
    tooltips.set(el, attachTooltip(el, value));
  },
  updated(el, { value }) {
    tooltips.get(el)?.update(value);
  },
  beforeUnmount(el) {
    tooltips.get(el)?.destroy();
    tooltips.delete(el);
  },
  getSSRProps: () => ({}),
};
