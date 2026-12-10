<template>
  <div>
    <p class="text-xs font-semibold uppercase tracking-wide text-muted-color">
      {{ base.category === 'historical' ? 'Historical U.S. military base' : 'U.S. military base' }}
    </p>
    <h2
      :id="headingId"
      tabindex="-1"
      class="rounded-sm text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {{ base.name }}
    </h2>
    <p v-if="base.other_names.length" class="text-sm text-muted-color">Also called {{ base.other_names.join(', ') }}</p>

    <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      <dt class="text-muted-color">Host</dt>
      <dd>
        <RouterLink :to="countryLink" class="text-primary underline hover:no-underline">{{ countryName(base.country) }}</RouterLink>
      </dd>
      <dt class="text-muted-color">Type</dt>
      <dd>
        {{ CATEGORY_LABELS[base.category] }}
        <span class="block text-xs text-muted-color">{{ CATEGORY_DESCRIPTIONS[base.category] }}</span>
      </dd>
      <template v-if="base.opened">
        <dt class="text-muted-color">Opened</dt>
        <dd>{{ formatPartialDate(base.opened) }}</dd>
      </template>
      <template v-if="base.closed">
        <dt class="text-muted-color">Closed</dt>
        <dd>{{ formatPartialDate(base.closed) }}</dd>
      </template>
    </dl>

    <p v-if="base.location_note" class="mt-2 text-xs text-muted-color">
      <span v-if="base.location?.precision === 'approximate'" class="font-semibold">Approximate location. </span>{{ base.location_note }}
    </p>

    <CitedExplanation v-if="base.body" :body="base.body" :sources="base.sources" :id-prefix="`base-${base.id}`" class="mt-3 text-sm" />

    <section v-if="related.length" class="mt-3">
      <h3 class="text-sm font-semibold">Related interventions</h3>
      <ul class="mt-1 space-y-1 text-sm">
        <li v-for="entry in related" :key="entry.id">
          <RouterLink :to="eventLink(entry.id, entry.countries)" class="text-primary underline hover:no-underline">{{ entry.title }}</RouterLink>
        </li>
      </ul>
    </section>

    <section v-if="!base.body" class="mt-3">
      <h3 class="text-sm font-semibold">Sources</h3>
      <ul class="mt-1 space-y-1 text-sm">
        <li v-for="source in base.sources" :key="source.id">
          <span v-if="source.authors?.length">{{ formatNames(source.authors) }}. </span>
          <a v-if="source.url" :href="source.url" target="_blank" rel="noopener noreferrer" class="text-primary underline hover:no-underline">
            {{ source.title }}
          </a>
          <span v-else>{{ source.title }}</span>
          <span class="text-muted-color">{{ sourceDetails(source) }}{{ source.pages ? ` ${source.pages}.` : '' }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, type RouteLocationRaw } from 'vue-router'
import CitedExplanation from './CitedExplanation.vue'
import { CATEGORY_DESCRIPTIONS, CATEGORY_LABELS } from '@/data/bases'
import { countryName, formatPartialDate } from '@/data/countries'
import { interventionIndex } from '@/data/content'
import { formatNames, sourceDetails } from '@/data/source-format'
import { mapQuery } from '@/composables/useMapLayers'
import type { MilitaryBase } from '@/data/types'

const props = defineProps<{ base: MilitaryBase; headingId: string }>()

const route = useRoute()

const countryLink = computed<RouteLocationRaw>(() => ({
  name: 'country',
  params: { code: props.base.country },
  query: mapQuery(route.query),
}))

const related = computed(() => interventionIndex.filter((entry) => props.base.related.includes(entry.id)))

function eventLink(id: string, countries: string[]): RouteLocationRaw {
  const code = countries.includes(props.base.country) ? props.base.country : countries[0]!
  return { name: 'event', params: { code, event: id }, query: mapQuery(route.query) }
}
</script>
