import { createApp } from 'vue'
import App from './App.vue'
// The order an app with a utility framework uses: classes before the
// utilities (a utility on the same element wins), tokens after (they replace
// the preset's theme variables of the same name).
import '../src/styles/reset.css'
import '../src/styles/components.css'
import 'virtual:uno.css'
import '../src/styles/tokens.css'
import '../src/styles/base.css'

createApp(App).mount('#app')
