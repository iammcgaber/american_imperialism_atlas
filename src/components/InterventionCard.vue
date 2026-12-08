<template>
  <article
    :id="`event-${doc.id}`"
    class="rounded-lg border p-4 transition-colors"
    :class="
      active
        ? 'border-primary bg-primary-50 dark:bg-primary-950/40'
        : 'border-surface-200 bg-surface-0 dark:border-surface-700 dark:bg-surface-900'
    "
  >
    <p class="text-sm text-muted-color">{{ formatRange(doc.start, doc.end) }}</p>
    <h3 class="mt-1 text-lg font-semibold leading-snug">
      <RouterLink :to="{ name: 'event', params: { code, event: doc.id }, query: mapQuery(route.query) }" class="hover:underline">
        {{ doc.title }}
      </RouterLink>
    </h3>

    <div class="mt-2 flex flex-wrap gap-1">
      <Tag v-for="type in doc.types" :key="type" :value="formatType(type)" severity="secondary" />
      <Tag v-if="doc.status === 'draft'" value="Draft" severity="warn" />
    </div>

    <p class="mt-3 leading-relaxed">{{ doc.summary }}</p>

    <section v-if="doc.sources.length" class="mt-4">
      <h4 class="text-sm font-semibold">Sources</h4>
      <ol class="mt-1 list-decimal space-y-1 pl-5 text-sm">
        <li v-for="source in doc.sources" :key="source.id">
          <a v-if="source.url" :href="source.url" target="_blank" rel="noopener noreferrer" class="text-primary underline hover:no-underline">
            {{ source.title }}
          </a>
          <span v-else>{{ source.title }}</span>
          <span v-if="source.publisher" class="text-muted-color">. {{ source.publisher }}</span>
          <span v-if="source.date" class="text-muted-color">, {{ source.date.slice(0, 4) }}</span>
        </li>
      </ol>
    </section>

    <section v-if="doc.videos?.length || doc.resources?.length" class="mt-4">
      <h4 class="text-sm font-semibold">Watch and read more</h4>
      <ul class="mt-1 space-y-1 text-sm">
        <li v-for="link in [...(doc.videos ?? []), ...(doc.resources ?? [])]" :key="link.url">
          <a :href="link.url" target="_blank" rel="noopener noreferrer" class="text-primary underline hover:no-underline">
            {{ link.title }}
          </a>
        </li>
      </ul>
    </section>
  </article>
</template>

<script setup lang="ts">
import { formatRange, formatType } from '@/data/countries'
import type { InterventionDocument } from '@/data/types'
import { useRoute } from 'vue-router'
import { mapQuery } from '@/composables/useMapLayers'

defineProps<{ doc: InterventionDocument; code: string; active?: boolean }>()

const route = useRoute()
</script>
