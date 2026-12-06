<template>
  <div class="flex h-full flex-col bg-surface-0 text-color dark:bg-surface-950">
    <header
      class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-surface-200 px-4 py-2 dark:border-surface-800"
    >
      <RouterLink :to="{ name: 'home' }" class="flex items-center gap-2 font-semibold">
        <i class="pi pi-globe text-primary" aria-hidden="true" />
        Atlas of American Imperialism
      </RouterLink>
      <CountrySelect :counts="store.countsByCountry" :model-value="selectedCode" @select="openCountry" />
      <nav class="ml-auto flex items-center gap-1">
        <RouterLink v-slot="{ navigate }" :to="{ name: 'about' }" custom>
          <Button label="About" text size="small" @click="navigate" />
        </RouterLink>
        <Button
          :icon="dark ? 'pi pi-sun' : 'pi pi-moon'"
          :aria-label="dark ? 'Switch to light mode' : 'Switch to dark mode'"
          text
          rounded
          size="small"
          @click="dark = !dark"
        />
      </nav>
    </header>
    <main class="min-h-0 flex-1">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CountrySelect from '@/components/CountrySelect.vue'
import { useAtlasStore } from '@/stores/atlas'

const store = useAtlasStore()
const route = useRoute()
const router = useRouter()
const selectedCode = computed(() => (typeof route.params.code === 'string' ? route.params.code : null))

function openCountry(code: string) {
  router.push({ name: 'country', params: { code } })
}

const dark = ref(
  localStorage.getItem('atlas-theme') === 'dark' ||
    (!localStorage.getItem('atlas-theme') && window.matchMedia?.('(prefers-color-scheme: dark)').matches),
)

watchEffect(() => {
  document.documentElement.classList.toggle('app-dark', dark.value)
  localStorage.setItem('atlas-theme', dark.value ? 'dark' : 'light')
})
</script>
