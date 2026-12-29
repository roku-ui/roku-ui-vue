import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

// The library build: one ES entry, nothing bundled in. Components carry no
// styles of their own (every rule is in packages/css), so this emits no CSS;
// scripts/copy-css.mjs adds the stylesheets and the UnoCSS preset.
export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: {
        index: "src/index.ts",
      },
      formats: ["es"],
    },
    rollupOptions: {
      external: ["vue"],
    },
    sourcemap: true,
    minify: false,
  },
});
