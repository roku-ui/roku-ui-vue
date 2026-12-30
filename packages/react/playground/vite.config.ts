import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// The four components of the pilot on one page.
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  server: { port: 5200 },
});
