import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// The library build: two ES entries, nothing bundled in. Components carry no
// styles of their own (every rule is in src/styles), so this emits no CSS;
// scripts/build-css.mjs writes the stylesheets.
export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: {
        index: 'src/index.ts',
        uno: 'src/uno.ts',
      },
      formats: ['es'],
    },
    rollupOptions: {
      external: ['vue', 'unocss', /^@unocss\//, /^@jannchie\/iconify-json/],
    },
    sourcemap: true,
    minify: false,
  },
})
