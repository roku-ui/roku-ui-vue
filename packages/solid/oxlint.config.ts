import solid from "eslint-plugin-solid/configs/v2-strict";
import { defineConfig } from "oxlint";

// The default rules, with those for Solid 2, which oxlint runs from the ESLint plugin.
export default defineConfig({
  jsPlugins: ["eslint-plugin-solid"],
  rules: {
    ...solid.rules,
    // A ref made of an accessor, which it reads in an effect.
    "solid/reactivity": ["warn", { customReactiveFunctions: ["tooltip"] }],
  },
});
