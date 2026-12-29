import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

// The library build: one ES entry with the core in it, and Solid left out. Its
// JSX is compiled for the browser, which is all the pilot covers.
// scripts/ship.mjs adds the stylesheets, the UnoCSS preset and the types of the core.
export default defineConfig({
  plugins: [solid()],
  build: {
    lib: {
      entry: { index: "src/index.ts" },
      formats: ["es"],
    },
    rollupOptions: {
      external: [/^(?:solid-js|@solidjs\/web)(?:$|\/)/],
    },
    sourcemap: true,
    minify: false,
  },
});
