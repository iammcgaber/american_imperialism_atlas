import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import { atlasPreset } from './theme'
import App from './App.vue'
import { createAtlasRouter } from './router'
import 'leaflet/dist/leaflet.css'
import 'primeicons/primeicons.css'
import './style.css'

const app = createApp(App)

app.use(createPinia())
app.use(createAtlasRouter())
app.use(PrimeVue, {
  theme: {
    preset: atlasPreset,
    options: { darkModeSelector: '.app-dark' },
  },
  // PrimeVue 5 license key, supplied at build time (see README). Never commit it.
  license: import.meta.env.VITE_PRIMEUI_LICENSE,
})

app.mount('#app')
