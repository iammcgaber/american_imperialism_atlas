<template>
  <Drawer
    :visible="!!code"
    position="right"
    :modal="false"
    :dismissable="false"
    class="w-full! md:w-[24rem]! lg:w-[30rem]!"
    :pt="{ content: { class: 'pt-0' } }"
    @update:visible="(open: boolean) => !open && emit('close')"
  >
    <template #header>
      <div>
        <p class="text-xs font-semibold uppercase tracking-wide text-muted-color">Country</p>
        <h2 class="text-2xl font-bold">{{ name }}</h2>
      </div>
    </template>

    <div v-if="state === 'loading'" class="flex flex-col gap-3" aria-busy="true">
      <Skeleton v-for="n in 2" :key="n" height="9rem" />
    </div>

    <Message v-else-if="state === 'error'" severity="error">
      Could not load this country's entries. Try reloading the page.
    </Message>

    <div v-else-if="docs.length === 0" class="py-6">
      <p>No interventions have been documented for {{ name }} yet.</p>
      <p class="mt-2 text-sm text-muted-color">
        Entries are added through pull requests with sources for every claim. See the
        <RouterLink :to="{ name: 'about' }" class="text-primary hover:underline">About page</RouterLink>.
      </p>
    </div>

    <Timeline v-else :value="docs" data-key="id" class="country-timeline">
      <template #marker="{ item }">
        <span
          class="block h-3 w-3 rounded-full border-2"
          :class="item.id === event ? 'border-primary bg-primary' : 'border-primary bg-surface-0'"
        />
      </template>
      <template #content="{ item }">
        <InterventionCard :doc="item" :code="code!" :active="item.id === event" class="mb-4" />
      </template>
    </Timeline>
  </Drawer>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useAtlasStore } from '@/stores/atlas'
import { countryName } from '@/data/countries'
import type { InterventionDocument } from '@/data/types'
import InterventionCard from './InterventionCard.vue'

const props = defineProps<{ code?: string | null; event?: string | null }>()
const emit = defineEmits<{ close: [] }>()

const store = useAtlasStore()
const docs = ref<InterventionDocument[]>([])
const name = computed(() => (props.code ? countryName(props.code) : ''))
const state = computed(() => (props.code ? (store.status.get(props.code) ?? 'loading') : 'idle'))

watch(
  () => props.code,
  async (code) => {
    docs.value = []
    if (!code) return
    try {
      const loaded = await store.ensureCountry(code)
      if (code === props.code) docs.value = loaded
    } catch {
      // State is tracked in the store and shown above.
    }
  },
  { immediate: true },
)

// Bring the event from the URL into view once its card is rendered.
watch(
  () => [props.event, docs.value] as const,
  async ([event]) => {
    if (!event) return
    await nextTick()
    document.getElementById(`event-${event}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  },
)
</script>

<style scoped>
/* Single-sided timeline: hide the empty "opposite" column. */
.country-timeline :deep(.p-timeline-event-opposite) {
  display: none;
}
</style>
