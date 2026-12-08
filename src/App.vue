<template>
  <div class="flex h-full flex-col bg-surface-0 text-color dark:bg-surface-950">
    <header
      class="flex items-center gap-2 border-b border-surface-200 px-3 py-2 md:gap-4 md:px-4 dark:border-surface-800"
    >
      <RouterLink :to="{ name: 'home' }" class="flex shrink-0 items-center gap-2 font-semibold">
        <AppLogo class="h-8 w-8" />
        <!-- Phones and tablets show only the logo; the name stays available to screen readers. -->
        <span class="sr-only lg:not-sr-only">Atlas of American Imperialism</span>
      </RouterLink>
      <CountrySelect
        class="min-w-0 flex-1 md:flex-none"
        :counts="store.countsByCountry"
        :model-value="selectedCode"
        @select="openCountry"
      />
      <nav class="ml-auto hidden items-center gap-1 md:flex" aria-label="Site">
        <RouterLink v-slot="{ navigate }" :to="{ name: 'quiz' }" custom>
          <Button label="Quiz" text size="small" @click="navigate" />
        </RouterLink>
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
      <!-- On phones the links and theme switch move into a menu so the header fits on one row. -->
      <div class="shrink-0 md:hidden">
        <Button
          icon="pi pi-bars"
          aria-label="Menu"
          aria-haspopup="true"
          :aria-controls="menuId"
          :aria-expanded="menuOpen"
          text
          rounded
          @click="menu?.toggle($event)"
        />
        <Menu :id="menuId" ref="menu" :model="menuItems" popup @show="menuOpen = true" @hide="menuOpen = false" />
      </div>
    </header>
    <main class="min-h-0 flex-1">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { MenuItem } from 'primevue/menuitem'
import AppLogo from '@/components/AppLogo.vue'
import CountrySelect from '@/components/CountrySelect.vue'
import { COUNTRY_DRAWER_TITLE_ID } from '@/a11y'
import { useAtlasStore } from '@/stores/atlas'
import { useTheme } from '@/composables/useTheme'
import { mapQuery } from '@/composables/useMapLayers'

const store = useAtlasStore()
const route = useRoute()
const router = useRouter()
const selectedCode = computed(() => (typeof route.params.code === 'string' ? route.params.code : null))

/**
 * Opens a country picked in the search box and moves focus to the panel's heading, so keyboard and
 * screen-reader users land on the timeline instead of having to tab across the map to reach it.
 */
async function openCountry(code: string) {
  // Keep the map's layers on when moving from one country to another.
  const onMap = route.name === 'home' || route.name === 'country' || route.name === 'event'
  const query = onMap ? mapQuery(route.query) : {}
  await router.push({ name: 'country', params: { code }, query })
  await nextTick()
  // The search box returns focus to itself as its list closes; move it on after that.
  setTimeout(() => document.getElementById(COUNTRY_DRAWER_TITLE_ID)?.focus(), 0)
}

const { dark } = useTheme()

const menu = useTemplateRef<{ toggle: (event: Event) => void }>('menu')
const menuId = `site-menu-${useId()}`
/** Tells screen readers whether the phone menu is open. */
const menuOpen = ref(false)
const menuItems = computed<MenuItem[]>(() => [
  { label: 'Quiz', icon: 'pi pi-question-circle', command: () => router.push({ name: 'quiz' }) },
  { label: 'About', icon: 'pi pi-info-circle', command: () => router.push({ name: 'about' }) },
  {
    label: dark.value ? 'Light mode' : 'Dark mode',
    icon: dark.value ? 'pi pi-sun' : 'pi pi-moon',
    command: () => (dark.value = !dark.value),
  },
])
</script>
