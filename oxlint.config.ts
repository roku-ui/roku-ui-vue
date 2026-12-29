import { defineConfig } from "oxlint";

// The default rules, with those for Vue. The React and the Solid package have
// a config of their own, which is read in place of this one.
export default defineConfig({
  plugins: ["eslint", "typescript", "unicorn", "oxc", "vue"],
});
