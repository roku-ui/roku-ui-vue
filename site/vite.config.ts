import process from 'node:process'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { presetWind4 } from 'unocss'
import UnoCSS from 'unocss/vite'
import { defineConfig } from 'vite'
import { presetRoku } from '../src/uno'
import { markdown } from './markdown'
import { pages } from './nav'

const root = fileURLToPath(new URL('../', import.meta.url))

// The documentation site: the Markdown in docs/, rendered with the library it
// documents. SITE_BASE is the path it is served under, when not at the root.
export default defineConfig(async () => ({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: process.env.SITE_BASE ?? '/',
  plugins: [
    await markdown({ root, routes: pages.map(page => page.to), pages }),
    vue(),
    UnoCSS({
      configFile: false,
      presets: [presetRoku(), presetWind4()],
      // The examples in the docs are rendered, so their classes are scanned too.
      content: { pipeline: { include: [/\.(?:vue|md|ts)($|\?)/] } },
    }),
  ],
  resolve: {
    // The demos import the library the way an app does.
    alias: { '@roku-ui/vue': fileURLToPath(new URL('../src/index.ts', import.meta.url)) },
  },
  server: { port: 5198 },
  build: { outDir: 'dist', emptyOutDir: true },
}))
