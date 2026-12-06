/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import Components from 'unplugin-vue-components/vite'
import { PrimeVueResolver } from '@primevue/auto-import-resolver'
import { contentPlugin } from './build/content-plugin.ts'
import { cspPlugin } from './build/csp-plugin.ts'

export default defineConfig({
  plugins: [
    contentPlugin(),
    vue(),
    // Auto-imports PrimeVue components used in templates (tree-shaken).
    Components({ resolvers: [PrimeVueResolver()], dts: 'components.d.ts' }),
    tailwindcss(),
    cspPlugin(),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        // Long-lived vendor chunks so content or app changes don't bust the whole cache.
        codeSplitting: {
          groups: [
            { name: 'leaflet', test: /node_modules[\\/]leaflet/ },
            { name: 'primevue', test: /node_modules[\\/](primevue|@primevue|@primeuix)/ },
            { name: 'vue', test: /node_modules[\\/](@vue|vue|vue-router|pinia)[\\/]/ },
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
