<template>
  <div class="relative h-full">
    <h1 class="sr-only">World map of documented U.S. interventions</h1>
    <AtlasMap :counts="store.countsByCountry" :selected="code" @select="openCountry" />
    <CountryDrawer :code="code" :event="event" @close="router.push({ name: 'home', query: mapQuery(route.query) })" />
  </div>
</template>

<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AtlasMap from '@/components/AtlasMap.vue'
import CountryDrawer from '@/components/CountryDrawer.vue'
import { useAtlasStore } from '@/stores/atlas'
import { countryName } from '@/data/countries'
import { mapQuery } from '@/composables/useMapLayers'

const store = useAtlasStore()
const route = useRoute()
const router = useRouter()

const code = computed(() => (typeof route.params.code === 'string' ? route.params.code : null))
const event = computed(() => (typeof route.params.event === 'string' ? route.params.event : null))

function openCountry(next: string) {
  router.push({ name: 'country', params: { code: next }, query: mapQuery(route.query) })
}

watchEffect(() => {
  document.title = code.value
    ? `${countryName(code.value)} · Atlas of American Imperialism`
    : 'Atlas of American Imperialism'
})
</script>
