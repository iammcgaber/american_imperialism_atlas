<template>
  <article class="text-sm">
    <h2 class="text-base font-semibold leading-snug">{{ KIND_LABEL[strike.kind] }}, {{ formatStrikeDate(strike.date) }}</h2>
    <p class="text-muted-color">{{ where }}</p>

    <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
      <template v-for="item in facts" :key="item.term">
        <dt class="font-medium">{{ item.term }}</dt>
        <dd>{{ item.value }}</dd>
      </template>
    </dl>

    <p class="mt-3 text-xs text-muted-color">
      Figures are the low and high counts in news and official reports; "civilian" follows the source's own
      definitions.
    </p>

    <section class="mt-3">
      <h3 class="text-sm font-semibold">Source</h3>
      <p class="mt-1">
        <a :href="pages[strike.country]" target="_blank" rel="noopener noreferrer" class="text-primary underline hover:no-underline">
          America's Counterterrorism Wars: {{ countryName(strike.country) }}
        </a>
        <span class="text-muted-color">. New America, accessed {{ retrieved }}. Data licensed CC BY 4.0.</span>
      </p>
      <p v-if="strike.outlets.length" class="mt-1 text-muted-color">Reported by: {{ strike.outlets.join(', ') }}</p>
    </section>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { KIND_LABEL, formatStrikeDate } from '@/components/map/strikesLayer'
import { countryName } from '@/data/countries'
import { formatRange, type Strike, type StrikeData } from '@/data/strikes'

const props = defineProps<{
  strike: Strike
  pages: StrikeData['pages']
  retrieved: string
}>()

const where = computed(() => [props.strike.place, countryName(props.strike.country)].filter(Boolean).join(', '))

const facts = computed(() => {
  const s = props.strike
  return [
    { term: 'Reported killed', value: formatRange(s.killed) ?? 'Not reported' },
    { term: 'Civilians killed', value: formatRange(s.civilians) ?? 'Not reported' },
    { term: 'Strikes', value: s.strikes > 1 ? String(s.strikes) : null },
    { term: 'Reported target', value: s.target },
    { term: 'President', value: s.president },
  ].filter((f): f is { term: string; value: string } => f.value !== null)
})
</script>
