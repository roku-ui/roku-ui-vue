import { createApp } from "vue";
import App from "./App.vue";
import { router } from "./router";
// The order an app with UnoCSS uses (docs/setup.md), from source; the site's
// own rules (site.css) are outside any layer, like an app's.
import "../packages/css/dev/roku.css";
import "./site.css";
import "virtual:uno.css";
import "../packages/css/dev/roku-tokens.css";

createApp(App).use(router).mount("#app");
