import { createApp } from "vue";
import App from "./App.vue";
// The order an app with UnoCSS uses (docs/setup.md), from source. The reset
// and the classes are in the cascade layer `roku`, so the utilities win over a
// class; the tokens come after the utilities and replace the preset's theme
// variables of the same name.
import "../../css/dev/roku.css";
import "virtual:uno.css";
import "../../css/dev/roku-tokens.css";

createApp(App).mount("#app");
