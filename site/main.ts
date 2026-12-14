import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import '../src/styles/reset.css'
import '../src/styles/components.css'
import './site.css'
import 'virtual:uno.css'
import '../src/styles/tokens.css'
import '../src/styles/base.css'

createApp(App).use(router).mount('#app')
