import { defineConfig } from "vite";

// The library build: one ES entry with the core in it, and React left out.
// scripts/ship.mjs adds the stylesheets, the UnoCSS preset and the types of the core.
export default defineConfig({
  build: {
    lib: {
      entry: { index: "src/index.ts" },
      formats: ["es"],
    },
    rollupOptions: {
      external: [/^react(?:-dom)?(?:$|\/)/],
      // They hold state: an app with server components can import them as they are.
      output: { banner: "'use client'" },
    },
    sourcemap: true,
    minify: false,
  },
});
