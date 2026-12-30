import { defineConfig } from "oxlint";

// The default rules, with those for React: what its compiler relies on is among them.
export default defineConfig({
  plugins: ["eslint", "typescript", "unicorn", "oxc", "react"],
  rules: { "react/rules-of-hooks": "error" },
});
