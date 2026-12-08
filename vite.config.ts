/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import Components from 'unplugin-vue-components/vite'
import { PrimeVueResolver } from '@primevue/auto-import-resolver'
import { contentPlugin } from './build/content-plugin.ts'
import { cspPlugin } from './build/csp-plugin.ts'
import { iconFontDisplayPlugin } from './build/icon-font-plugin.ts'

export default defineConfig({
  plugins: [
    contentPlugin(),
    vue(),
    // Auto-imports PrimeVue components used in templates (tree-shaken).
    Components({ resolvers: [PrimeVueResolver()], dts: 'components.d.ts' }),
    tailwindcss(),
    cspPlugin(),
    iconFontDisplayPlugin(),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        // Long-lived vendor chunks so content or app changes don't bust the whole cache.
        // Vue comes first: a group also takes in the modules its members import, so listed after
        // PrimeVue the Vue runtime ended up inside the PrimeVue chunk.
        // The vendor tests only match JavaScript, so leaflet.css joins the app's stylesheet instead
        // of being a second render-blocking CSS file.
        codeSplitting: {
          groups: [
            { name: 'vue', test: /node_modules[\\/](@vue|vue|vue-router|pinia)[\\/].*\.m?js$/ },
            { name: 'leaflet', test: /node_modules[\\/]leaflet.*\.m?js$/ },
            { name: 'primevue', test: /node_modules[\\/](primevue|@primevue|@primeuix|@primeicons)[\\/].*\.m?js$/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
  },
})
