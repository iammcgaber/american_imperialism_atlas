<template>
  <div>
    <p v-for="(paragraph, index) in rendered.paragraphs" :key="index" class="mt-3 leading-relaxed first:mt-0">
      <template v-for="(segment, s) in paragraph" :key="s">
        <template v-if="segment.kind === 'text'">{{ segment.text }}</template>
        <!-- prettier-ignore -->
        <sup v-else class="-mx-1.5 whitespace-nowrap"><template v-for="(ref, r) in segment.refs" :key="r"><span v-if="ref.prefix" class="text-muted-color">{{ ref.prefix }}</span><a :href="`#${idPrefix}-source-${ref.n}`" class="relative inline-block px-2 text-primary underline hover:no-underline after:absolute after:-inset-x-0.5 after:-inset-y-3 after:content-['']" :title="ref.locator ? `${titleOf(ref.sourceId)}, ${ref.locator}` : titleOf(ref.sourceId)">{{ ref.n }}</a><template v-if="r < segment.refs.length - 1">,</template></template></sup>
      </template>
    </p>

    <section v-if="rendered.cited.length" class="mt-4">
      <h3 class="text-sm font-semibold">Sources</h3>
      <ol class="mt-1 space-y-1 text-sm">
        <li v-for="{ n, source } in rendered.cited" :id="`${idPrefix}-source-${n}`" :key="source.id" class="flex gap-2">
          <span class="text-muted-color">{{ n }}.</span>
          <span>
            <span v-if="source.authors?.length">{{ formatNames(source.authors) }}. </span>
            <a v-if="source.url" :href="source.url" target="_blank" rel="noopener noreferrer" class="text-primary underline hover:no-underline">
              {{ source.title }}
            </a>
            <span v-else>{{ source.title }}</span>
            <span class="text-muted-color">{{ sourceDetails(source) }}</span>
          </span>
        </li>
      </ol>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { renderCitedBody } from '@/data/citations'
import { formatNames, sourceDetails } from '@/data/source-format'
import type { Source } from '@/data/types'

const props = defineProps<{ body: string; sources: Source[]; idPrefix: string }>()

const rendered = computed(() => renderCitedBody(props.body, props.sources))

function titleOf(id: string): string {
  return props.sources.find((source) => source.id === id)?.title ?? id
}
</script>
