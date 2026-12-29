import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

// The library build: one ES entry with the core in it, and Vue left out.
// Components carry no styles of their own (every rule is in packages/css), so
// this emits no CSS; scripts/ship.mjs adds the stylesheets, the UnoCSS preset
// and the types of the core.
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
