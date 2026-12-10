<template>
  <Drawer
    :visible="!!code"
    position="right"
    :modal="false"
    :dismissable="false"
    class="w-full! md:w-[24rem]! lg:w-[30rem]!"
    :pt="{ root: { 'aria-labelledby': headingId }, content: { class: 'pt-0' } }"
    @update:visible="(open: boolean) => !open && emit('close')"
    @after-hide="restoreFocus"
  >
    <template #header>
      <div>
        <p class="text-xs font-semibold uppercase tracking-wide text-muted-color">Country</p>
        <h2
          :id="headingId"
          tabindex="-1"
          class="rounded-sm text-2xl font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {{ name }}
        </h2>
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
        <RouterLink :to="{ name: 'about' }" class="text-primary underline hover:no-underline">About page</RouterLink>.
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

    <section v-if="countryBases.length" class="mt-6 border-t border-surface-200 pt-4 dark:border-surface-700" :aria-labelledby="basesHeadingId">
      <h3 :id="basesHeadingId" class="text-lg font-semibold">U.S. military bases</h3>
      <p v-if="activeBaseCount" class="mt-1 text-sm text-muted-color">
        {{ activeBaseCount === 1 ? '1 active base' : `${activeBaseCount} active bases` }} listed by the Congressional Research
        Service (2024). Other lists, which also count smaller sites, can be longer.
      </p>
      <p v-if="activeBaseCount < countryBases.length" class="mt-1 text-sm text-muted-color">
        {{ countryBases.length - activeBaseCount === 1 ? '1 historical base' : `${countryBases.length - activeBaseCount} historical bases` }}
        the U.S. military has left.
      </p>
      <ul class="mt-2 divide-y divide-surface-200 dark:divide-surface-700">
        <li v-for="base in countryBases" :key="base.id" class="flex items-center justify-between gap-3 py-2">
          <span>
            <span class="block">{{ base.name }}</span>
            <span class="block text-xs text-muted-color">
              {{ CATEGORY_LABELS[base.category] }}<template v-if="base.closed">, closed {{ formatPartialDate(base.closed) }}</template>
            </span>
          </span>
          <Button
            v-if="base.location"
            label="Show on map"
            :aria-label="`Show on map: ${base.name}`"
            icon="pi pi-map-marker"
            size="small"
            text
            class="shrink-0"
            @click="showOnMap(base.id)"
          />
          <span v-else class="shrink-0 text-xs text-muted-color">Location not mapped</span>
        </li>
      </ul>
    </section>
  </Drawer>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAtlasStore } from '@/stores/atlas'
import { countryName, formatPartialDate } from '@/data/countries'
import type { InterventionDocument } from '@/data/types'
import InterventionCard from './InterventionCard.vue'
import { CATEGORY_LABELS, basesForCountry, isActive } from '@/data/bases'
import { useMapLayers } from '@/composables/useMapLayers'
import { COUNTRY_DRAWER_TITLE_ID, focusCountrySearch } from '@/a11y'
import { countryPanelWidth } from '@/layout'

/** Labels the panel, and is where focus goes when a country is picked from the search box. */
const headingId = COUNTRY_DRAWER_TITLE_ID

const props = defineProps<{ code?: string | null; event?: string | null }>()
const emit = defineEmits<{ close: [] }>()

const store = useAtlasStore()
const docs = ref<InterventionDocument[]>([])
const name = computed(() => (props.code ? countryName(props.code) : ''))
const state = computed(() => (props.code ? (store.status.get(props.code) ?? 'loading') : 'idle'))

const basesHeadingId = `${headingId}-bases`
const { selectPoint } = useMapLayers()

async function showOnMap(id: string) {
  await selectPoint('bases', id, { focus: true })
  // On phones this panel covers the whole map, so close it to show the base. The URL keeps the base selected.
  if (countryPanelWidth() === 0) emit('close')
}
const countryBases = computed(() => (props.code ? basesForCountry(store.bases, props.code) : []))
const activeBaseCount = computed(() => countryBases.value.filter(isActive).length)

watch(
  () => props.code,
  async (code) => {
    docs.value = []
    if (!code) return
    // Loads the small bases chunk once; a failure just leaves the section out.
    store.ensureBases().catch(() => {})
    try {
      const loaded = await store.ensureCountry(code)
      if (code === props.code) docs.value = loaded
    } catch {
      // State is tracked in the store and shown above.
    }
  },
  { immediate: true },
)

/**
 * Remember where focus came from when it entered the panel (usually the search box) and send it back
 * there when the panel closes, so Escape or the close button doesn't drop keyboard users at the top
 * of the page. Without a usable opener, focus goes to the search box.
 */
let returnFocusTo: HTMLElement | null = null

function onFocusIn(event: FocusEvent) {
  const target = event.target
  const from = event.relatedTarget
  if (!(target instanceof Element) || !target.closest('.p-drawer')) return
  if (from instanceof HTMLElement && !from.closest('.p-drawer')) returnFocusTo = from
}

onMounted(() => document.addEventListener('focusin', onFocusIn))
onBeforeUnmount(() => document.removeEventListener('focusin', onFocusIn))

function restoreFocus() {
  const target = returnFocusTo
  returnFocusTo = null
  const active = document.activeElement
  // Only if focus would otherwise be lost, not if the visitor has already moved it elsewhere.
  const lost = !active || active === document.body || !!active.closest('.p-drawer')
  if (!lost) return
  if (target?.isConnected) target.focus()
  // Fall back to the search box when nothing outside opened the panel (a direct link or history
  // navigation) or the opener is gone (e.g. a map marker merged into a cluster).
  if (!target?.isConnected || document.activeElement !== target) focusCountrySearch()
}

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
