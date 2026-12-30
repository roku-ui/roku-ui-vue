import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { presetWind4 } from "unocss";
import UnoCSS from "unocss/vite";
import { defineConfig } from "vite";
import { presetRoku } from "../../css/src/uno";

// The demo page: every class and component on one screen, in both schemes.
// It loads the library the way an app with UnoCSS does (see main.ts).
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [
    vue(),
    UnoCSS({
      configFile: false,
      presets: [presetRoku(), presetWind4()],
      content: { pipeline: { include: [/\.vue($|\?)/] } },
    }),
  ],
  server: { port: 5199 },
});
