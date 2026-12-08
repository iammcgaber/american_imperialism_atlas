<template>
  <article>
    <p class="text-xs font-semibold uppercase tracking-wide text-muted-color">Reported U.S. strike</p>
    <h2
      :id="headingId"
      tabindex="-1"
      class="rounded-sm text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {{ KIND_LABEL[strike.kind] }}, {{ formatStrikeDate(strike.date) }}
    </h2>

    <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      <dt class="text-muted-color">Country</dt>
      <dd>
        <RouterLink :to="countryLink" class="text-primary underline hover:no-underline">{{ countryName(strike.country) }}</RouterLink>
      </dd>
      <template v-for="item in facts" :key="item.term">
        <dt class="text-muted-color">{{ item.term }}</dt>
        <dd>{{ item.value }}</dd>
      </template>
    </dl>

    <p class="mt-2 text-xs text-muted-color">
      Death counts are the lowest and highest figures in news and official reports. Who counts as a civilian follows
      the source's definitions.
    </p>

    <section class="mt-3 text-sm">
      <h3 class="font-semibold">Source</h3>
      <p class="mt-1">
        <a :href="pages[strike.country]" target="_blank" rel="noopener noreferrer" class="text-primary underline hover:no-underline">
          America's Counterterrorism Wars: {{ countryName(strike.country) }}
        </a>
        <span class="text-muted-color">. New America, accessed {{ retrieved }}. Data licensed CC BY 4.0.</span>
      </p>
      <p v-if="strike.outlets.length" class="mt-1 text-muted-color">Reported by {{ strike.outlets.join(', ') }}.</p>
    </section>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, type RouteLocationRaw } from 'vue-router'
import { KIND_LABEL, formatStrikeDate } from '@/components/map/strikesLayer'
import { mapQuery } from '@/composables/useMapLayers'
import { countryName } from '@/data/countries'
import { formatRange, type Strike, type StrikeData } from '@/data/strikes'

const props = defineProps<{
  strike: Strike
  pages: StrikeData['pages']
  retrieved: string
  headingId: string
}>()

const route = useRoute()

const countryLink = computed<RouteLocationRaw>(() => ({
  name: 'country',
  params: { code: props.strike.country },
  query: mapQuery(route.query),
}))

const facts = computed(() => {
  const s = props.strike
  return [
    { term: 'Place', value: s.place },
    { term: 'Reported killed', value: formatRange(s.killed) ?? 'Not reported' },
    { term: 'Civilians killed', value: formatRange(s.civilians) ?? 'Not reported' },
    { term: 'Strikes', value: s.strikes > 1 ? String(s.strikes) : null },
    { term: 'Reported target', value: s.target },
    { term: 'President', value: s.president },
  ].filter((f): f is { term: string; value: string } => f.value !== null)
})
</script>
