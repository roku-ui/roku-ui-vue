import { defineConfig } from "vite";

// The UnoCSS preset as an ES module. scripts/build-css.mjs writes the stylesheets.
export default defineConfig({
  build: {
    lib: {
      entry: { uno: "src/uno.ts" },
      formats: ["es"],
    },
    rollupOptions: {
      external: ["unocss", /^@jannchie\/iconify-json/],
    },
    sourcemap: true,
    minify: false,
  },
});
