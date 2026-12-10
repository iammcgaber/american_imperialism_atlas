<template>
  <div class="relative h-full w-full">
    <div ref="mapEl" class="h-full w-full" role="application" aria-label="World map of documented interventions" />

    <div
      v-if="loadError"
      class="absolute inset-0 flex items-center justify-center bg-surface-0/80 dark:bg-surface-950/80"
    >
      <Message severity="error">{{ loadError }}</Message>
    </div>

    <!-- Details of a point picked on an optional layer, such as a base. Sits clear of the zoom buttons. -->
    <section
      v-if="pointBase || pointStrike"
      class="absolute top-3 left-14 z-[1001] max-h-[calc(100%-7rem)] w-[min(22rem,calc(100%-4.5rem))] overflow-y-auto rounded-md border border-surface-200 bg-surface-0 p-4 pr-10 shadow-md dark:border-surface-700 dark:bg-surface-900"
      :aria-labelledby="pointHeadingId"
      @keydown.esc="closePoint"
    >
      <Button
        icon="pi pi-times"
        text
        rounded
        severity="secondary"
        size="small"
        :aria-label="pointBase ? 'Close base details' : 'Close strike details'"
        class="absolute! top-2 right-2"
        @click="closePoint"
      />
      <BaseDetail v-if="pointBase" :base="pointBase" :heading-id="pointHeadingId" />
      <StrikeDetail
        v-else-if="pointStrike && strikeData"
        :strike="pointStrike"
        :pages="strikeData.pages"
        :retrieved="strikeData.retrieved"
        :heading-id="pointHeadingId"
      />
    </section>

    <div class="absolute bottom-6 left-3 z-[1000] flex flex-col items-start gap-2">
      <div
        :id="legendId"
        class="rounded-md border border-surface-200 bg-surface-0/95 p-3 text-xs shadow-sm md:block dark:border-surface-700 dark:bg-surface-900/95"
        :class="legendOpen ? 'block' : 'hidden'"
      >
        <p class="mb-2 font-semibold">Documented interventions</p>
        <ul class="flex flex-col gap-1">
          <li v-for="(item, i) in legend" :key="i" class="flex items-center gap-2">
            <span class="inline-block h-3 w-5 rounded-sm border border-black/10" :style="{ background: item.color }" />
            {{ item.label }}
          </li>
        </ul>
        <p class="mt-2 flex items-center gap-2 border-t border-surface-200 pt-2 dark:border-surface-700">
          <span class="atlas-cluster atlas-cluster--legend" aria-hidden="true">3</span>
          Small countries, grouped
        </p>

        <div role="group" :aria-labelledby="`${legendId}-layers`" class="mt-2 max-w-64 border-t border-surface-200 pt-2 dark:border-surface-700">
          <p :id="`${legendId}-layers`" class="mb-2 font-semibold">Layers</p>
          <div v-for="mapLayer in MAP_LAYERS" :key="mapLayer.id" class="mb-1">
            <div class="flex items-center gap-2">
              <ToggleSwitch
                :input-id="`${legendId}-layer-${mapLayer.id}`"
                :model-value="isOn(mapLayer.id)"
                @update:model-value="(on: boolean) => setLayer(mapLayer.id, on)"
              />
              <label :for="`${legendId}-layer-${mapLayer.id}`">{{ mapLayer.label }}</label>
            </div>
            <template v-if="isOn(mapLayer.id)">
              <div v-if="mapLayer.id === 'bases'" class="mt-2 flex flex-col gap-1">
                <p v-if="store.basesStatus === 'loading'" aria-live="polite">Loading bases…</p>
                <div v-else-if="store.basesStatus === 'error'" class="flex flex-col items-start gap-1">
                  <p class="text-red-700 dark:text-red-300" role="alert">Could not load the bases.</p>
                  <Button label="Try again" size="small" severity="secondary" @click="syncBasesLayer" />
                </div>
                <template v-else>
                  <p class="font-semibold">Active</p>
                  <p class="flex items-center gap-2">
                    <span class="atlas-base atlas-base--persistent atlas-base--legend" aria-hidden="true"><span /></span>
                    {{ CATEGORY_LABELS.persistent }}
                  </p>
                  <p class="flex items-center gap-2">
                    <span class="atlas-base atlas-base--other atlas-base--legend" aria-hidden="true"><span /></span>
                    {{ CATEGORY_LABELS.other }}
                  </p>
                  <p v-if="historicalBaseCount" class="mt-1 font-semibold">No longer used</p>
                  <p v-if="historicalBaseCount" class="flex items-center gap-2">
                    <span class="atlas-base atlas-base--historical atlas-base--legend" aria-hidden="true"><span /></span>
                    {{ CATEGORY_LABELS.historical }}
                  </p>
                  <p v-if="historicalBaseCount" class="mt-1 flex items-center gap-2">
                    <span class="atlas-base-cluster atlas-base-cluster--mixed atlas-base-cluster--legend" aria-hidden="true"><span>3</span></span>
                    Group that includes historical bases
                  </p>
                  <p class="mt-1 text-muted-color">
                    {{ store.bases.length - historicalBaseCount }} active bases listed by the
                    <a :href="CRS_URL" target="_blank" rel="noopener noreferrer" class="text-primary underline hover:no-underline">Congressional Research Service</a>
                    (2024). Counts that include smaller sites reach about 750
                    (<a :href="VINE_URL" target="_blank" rel="noopener noreferrer" class="text-primary underline hover:no-underline">Vine, 2021</a>).
                    <template v-if="historicalBaseCount">
                      {{ historicalBaseCount === 1 ? '1 historical base' : `${historicalBaseCount} historical bases` }}, each with its own sources.
                    </template>
                  </p>
                </template>
              </div>
              <component :is="mapLayer.controls" v-if="mapLayer.controls" />
            </template>
          </div>
        </div>
      </div>
      <!-- On phones the key starts closed so it doesn't cover a quarter of the map. -->
      <Button
        class="md:hidden!"
        :label="legendOpen ? 'Hide key' : 'Map key'"
        :icon="legendOpen ? 'pi pi-times' : 'pi pi-list'"
        :aria-expanded="legendOpen"
        :aria-controls="legendId"
        severity="secondary"
        size="small"
        raised
        @click="legendOpen = !legendOpen"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import L from 'leaflet'
import { MarkerClusterGroup, type ClusterEvent, type MarkerCluster } from 'leaflet.markercluster'
import { countryPanelWidth } from '@/layout'
import BaseDetail from './BaseDetail.vue'
import StrikeDetail from './StrikeDetail.vue'
import { STRIKES_ATTRIBUTION, strikeClusterIconFor, strikeIconFor, strikeLabel } from './map/strikesLayer'
import { useStrikes } from '@/composables/useStrikes'
import { countStrikes, type Strike } from '@/data/strikes'
import { CATEGORY_LABELS, isActive } from '@/data/bases'
import { countryName, formatPartialDate } from '@/data/countries'
import { MAP_LAYERS } from '@/data/map-layers'
import { pointFocusRequested, useMapLayers } from '@/composables/useMapLayers'
import { useAtlasStore } from '@/stores/atlas'
import type { MilitaryBase } from '@/data/types'
import {
  COUNT_BUCKETS,
  bucketFor,
  loadCountryShapes,
  loadSmallCountries,
  type CountryFeature,
  type SmallCountry,
} from '@/data/geo'

const props = defineProps<{
  counts: Map<string, number>
  selected?: string | null
}>()

const emit = defineEmits<{ select: [code: string] }>()

// Sequential palette, light to dark. Bucket 0 = nothing documented yet.
const PALETTE = ['#e7e5e4', '#fde68a', '#f59e0b', '#c2410c', '#7f1d1d']

// Country fills are the same in light and dark mode (only the sea changes), so one border colour
// works for both. Stone 500 reads clearly against the pale "none yet" grey; the selected outline
// stays near-black and thicker so it still stands out.
const BORDER = { color: '#78716c', weight: 0.8 }
const SELECTED_BORDER = { color: '#0f172a', weight: 2.5 }

const legend = computed(() =>
  COUNT_BUCKETS.map((min, i) => {
    const next = COUNT_BUCKETS[i + 1]
    const label = i === 0 ? 'None yet' : next === undefined ? `${min}+` : next - 1 === min ? `${min}` : `${min}–${next - 1}`
    return { color: PALETTE[i], label }
  }),
)

const legendId = `map-key-${useId()}`
const pointHeadingId = `map-point-${useId()}`
const legendOpen = ref(false)

const mapEl = useTemplateRef<HTMLDivElement>('mapEl')
const loadError = ref<string | null>(null)
/** True once the country shapes are drawn, so optional layers draw on top of them. */
const mapReady = ref(false)
let map: L.Map | undefined
let layer: L.GeoJSON | undefined
/**
 * Countries too small to see or click at world scale (or missing from the 1:110m shapes, like
 * Grenada) get a marker. Markers that crowd together merge into a numbered cluster.
 */
let smallGroup: MarkerClusterGroup | undefined
const smallMarkers = new Map<string, L.Marker>()
const smallByMarker = new Map<L.Layer, SmallCountry>()

function countForCode(code?: string | null) {
  return code ? (props.counts.get(code) ?? 0) : 0
}

function countFor(feature?: CountryFeature) {
  return countForCode(feature?.properties.iso2)
}

function interventionsLabel(count: number) {
  return count === 1 ? '1 intervention' : `${count} interventions`
}

function styleFor(feature?: CountryFeature): L.PathOptions {
  const isSelected = !!feature?.properties.iso2 && feature.properties.iso2 === props.selected
  return {
    fillColor: PALETTE[bucketFor(countFor(feature))],
    fillOpacity: 1,
    ...(isSelected ? SELECTED_BORDER : BORDER),
  }
}

function tooltipFor(label: string, count: number): HTMLElement {
  const el = document.createElement('div')
  const name = document.createElement('strong')
  name.textContent = label
  el.append(name, document.createElement('br'), interventionsLabel(count))
  return el
}

function smallIconFor(country: SmallCountry): L.DivIcon {
  const selected = country.iso2 === props.selected
  return L.divIcon({
    className: `atlas-small-country${selected ? ' atlas-small-country--selected' : ''}`,
    html: `<span style="background:${PALETTE[bucketFor(countForCode(country.iso2))]}"></span>`,
    // The dot stays small, but the tappable area meets the 24px minimum target size for touch.
    iconSize: [24, 24],
  })
}

function clusterCountries(cluster: MarkerCluster) {
  return cluster.getAllChildMarkers().flatMap((m) => smallByMarker.get(m) ?? [])
}

/** A cluster shows how many countries it holds, shaded like the most-affected one inside it. */
function clusterIconFor(cluster: MarkerCluster): L.DivIcon {
  const countries = clusterCountries(cluster)
  const bucket = Math.max(0, ...countries.map((c) => bucketFor(countForCode(c.iso2))))
  const hasSelected = countries.some((c) => c.iso2 === props.selected)
  const el = document.createElement('span')
  el.textContent = String(countries.length)
  el.style.background = PALETTE[bucket]!
  el.style.color = bucket >= 3 ? '#ffffff' : '#1c1917'
  return L.divIcon({
    className: `atlas-cluster${hasSelected ? ' atlas-cluster--selected' : ''}`,
    html: el.outerHTML,
    iconSize: [30, 30],
  })
}

function clusterLabelFor(cluster: MarkerCluster): string {
  const countries = clusterCountries(cluster)
  const documented = countries.filter((c) => countForCode(c.iso2) > 0).length
  return `${countries.length} small countries${documented ? `, ${documented} with documented interventions` : ''}. Zoom in to see them.`
}

function clusterTooltipFor(cluster: MarkerCluster): string {
  const names = clusterCountries(cluster)
    .map((c) => c.name)
    .sort((a, b) => a.localeCompare(b, 'en'))
  const shown = names.slice(0, 8).join(', ')
  return names.length > 8 ? `${shown} and ${names.length - 8} more` : shown
}

/**
 * Leaflet makes markers focusable buttons but only fires `keypress` for them, so Enter and Space
 * are wired up here to do what a click does.
 */
function isActivationKey(event: L.LeafletEvent): boolean {
  const key = (event as L.LeafletKeyboardEvent).originalEvent?.key
  return key === 'Enter' || key === ' '
}

/**
 * Space on a cluster does what a click does. On Leaflet 1.x, markercluster already handles Enter itself (it listens to
 * `clusterkeypress` and ignores other keys), so handling Enter here too would open and close a fan in one press.
 */
function openClusterOnSpace(group: MarkerClusterGroup, event: L.LeafletEvent) {
  const original = (event as L.LeafletKeyboardEvent).originalEvent
  if (original?.key !== ' ') return
  original.preventDefault()
  // The group renames events from a cluster, so this reaches its handlers as `clusterclick`.
  group.fire('click', { layer: (event as ClusterEvent).layer })
}

function buildSmallCountries(countries: SmallCountry[]) {
  if (!map) return
  smallGroup = new MarkerClusterGroup({
    iconCreateFunction: clusterIconFor,
    clusterLabel: clusterLabelFor,
    // Tight radius: group only markers that would actually overlap, so islands split apart early.
    maxClusterRadius: 36,
    showCoverageOnHover: false,
    // At the closest zoom, a cluster that still can't split fans its markers out instead.
    spiderfyOnMaxZoom: true,
  })
  const markers = countries.map((country) => {
    const marker = L.marker([country.lat, country.lng], {
      icon: smallIconFor(country),
      title: country.name,
      alt: country.name,
      riseOnHover: true,
    })
    marker.bindTooltip(() => tooltipFor(country.name, countForCode(country.iso2)), { direction: 'top', offset: [0, -8] })
    marker.on('click', () => emit('select', country.iso2))
    marker.on('keypress', (event) => isActivationKey(event) && emit('select', country.iso2))
    smallMarkers.set(country.iso2, marker)
    smallByMarker.set(marker, country)
    return marker
  })
  smallGroup.addLayers(markers)
  smallGroup.on('clusterkeypress', (event) => smallGroup && openClusterOnSpace(smallGroup, event))
  smallGroup.on('clustermouseover', (event) => {
    const { layer: cluster } = event as ClusterEvent
    cluster.bindTooltip(clusterTooltipFor(cluster), { direction: 'top', offset: [0, -12] }).openTooltip()
  })
  smallGroup.addTo(map)
}

function refreshSmallCountries() {
  if (!smallGroup) return
  smallMarkers.forEach((marker, code) => {
    const country = smallByMarker.get(marker)
    if (country) marker.setIcon(smallIconFor(country))
    marker.options.title = country?.name ?? code
  })
  smallGroup.refreshClusters()
}

/* ---------- Bases layer ---------- */

const CRS_URL = 'https://www.congress.gov/crs-product/R48123'
const VINE_URL = 'https://doi.org/10.17606/7em4-hb13'
const BASES_ATTRIBUTION = `Bases: <a href="${CRS_URL}">Congressional Research Service</a>, locations: <a href="https://www.wikidata.org/">Wikidata</a>`

const store = useAtlasStore()
const { isOn, setLayer, point, selectPoint } = useMapLayers()

let baseGroup: MarkerClusterGroup | undefined
const baseMarkers = new Map<string, L.Marker>()
const baseByMarker = new Map<L.Layer, MilitaryBase>()

const pointBase = computed(() =>
  point.value?.layer === 'bases' ? (store.bases.find((base) => base.id === point.value!.id) ?? null) : null,
)

const historicalBaseCount = computed(() => store.bases.filter((base) => !isActive(base)).length)

function baseLabel(base: MilitaryBase): string {
  const where = base.location?.precision === 'approximate' ? ', approximate location' : ''
  const kind = isActive(base)
    ? `U.S. military base: ${CATEGORY_LABELS[base.category].toLowerCase()}`
    : `Historical U.S. military base${base.closed ? `, closed ${formatPartialDate(base.closed)}` : ''}`
  return `${base.name}, ${countryName(base.country)}. ${kind}${where}`
}

function baseIconFor(base: MilitaryBase): L.DivIcon {
  const selected = pointBase.value?.id === base.id
  return L.divIcon({
    className: `atlas-base atlas-base--${base.category}${selected ? ' atlas-base--selected' : ''}`,
    html: '<span></span>',
    // A small square, with a tappable area of at least 24px.
    iconSize: [24, 24],
  })
}

function clusterBases(cluster: MarkerCluster) {
  return cluster.getAllChildMarkers().flatMap((m) => baseByMarker.get(m) ?? [])
}

/** "Japan (15), South Korea (3)", largest first. */
function basesByCountry(bases: MilitaryBase[]): string {
  const counts = new Map<string, number>()
  for (const base of bases) counts.set(base.country, (counts.get(base.country) ?? 0) + 1)
  const sorted = [...counts].sort((a, b) => b[1] - a[1] || countryName(a[0]).localeCompare(countryName(b[0]), 'en'))
  const shown = sorted.slice(0, 5).map(([code, n]) => `${countryName(code)} (${n})`)
  return sorted.length > 5 ? `${shown.join(', ')} and ${sorted.length - 5} more countries` : shown.join(', ')
}

/** "7 U.S. bases (2 active, 5 historical)", or "3 U.S. bases" when none is historical. */
function baseCountLabel(bases: MilitaryBase[]): string {
  const historical = bases.filter((base) => !isActive(base)).length
  const total = `${bases.length} U.S. ${bases.length === 1 ? 'base' : 'bases'}`
  if (historical === 0) return total
  if (historical === bases.length) return `${total}, all historical`
  return `${total} (${bases.length - historical} active, ${historical} historical)`
}

/**
 * Blue when every base is active, amber when every base is historical. A group that holds any
 * historical base also carries a small diamond, so the difference doesn't rest on color alone.
 */
function baseClusterClass(bases: MilitaryBase[]): string {
  const historical = bases.filter((base) => !isActive(base)).length
  if (historical === 0) return ''
  return historical === bases.length ? ' atlas-base-cluster--historical' : ' atlas-base-cluster--mixed'
}

function baseClusterIconFor(cluster: MarkerCluster): L.DivIcon {
  const bases = clusterBases(cluster)
  const hasSelected = bases.some((base) => base.id === pointBase.value?.id)
  return L.divIcon({
    className: `atlas-base-cluster${baseClusterClass(bases)}${hasSelected ? ' atlas-base-cluster--selected' : ''}`,
    html: `<span>${bases.length}</span>`,
    iconSize: [32, 32],
  })
}

function buildBases(bases: MilitaryBase[]) {
  if (!map || baseGroup) return
  baseGroup = new MarkerClusterGroup({
    iconCreateFunction: baseClusterIconFor,
    clusterLabel: (cluster) => `${baseCountLabel(clusterBases(cluster))}: ${basesByCountry(clusterBases(cluster))}. Zoom in to see them.`,
    maxClusterRadius: 40,
    showCoverageOnHover: false,
    // Bases that share a spot (several in Okinawa or Kuwait) fan out at the closest zoom.
    spiderfyOnMaxZoom: true,
  })
  const markers = bases.flatMap((base) => {
    if (!base.location) return []
    const marker = L.marker([base.location.lat, base.location.lon], {
      icon: baseIconFor(base),
      title: baseLabel(base),
      alt: base.name,
      riseOnHover: true,
    })
    marker.bindTooltip(() => tooltipForBase(base), { direction: 'top', offset: [0, -8] })
    marker.on('click', () => openBase(base.id))
    marker.on('keypress', (event) => isActivationKey(event) && openBase(base.id))
    baseMarkers.set(base.id, marker)
    baseByMarker.set(marker, base)
    return [marker]
  })
  baseGroup.addLayers(markers)
  baseGroup.on('clustermouseover', (event) => {
    const { layer: cluster } = event as ClusterEvent
    const bases = clusterBases(cluster)
    cluster.bindTooltip(`${baseCountLabel(bases)}: ${basesByCountry(bases)}`, { direction: 'top', offset: [0, -14] }).openTooltip()
  })
  baseGroup.on('clusterkeypress', (event) => baseGroup && openClusterOnSpace(baseGroup, event))
}

function tooltipForBase(base: MilitaryBase): HTMLElement {
  const el = document.createElement('div')
  const name = document.createElement('strong')
  name.textContent = base.name
  el.append(name, document.createElement('br'), countryName(base.country))
  return el
}

/** Shows or hides the layer, loading the bases the first time it is shown. */
async function syncBasesLayer() {
  if (!map || !mapReady.value) return
  if (!isOn('bases')) {
    if (baseGroup && map.hasLayer(baseGroup)) {
      map.removeLayer(baseGroup)
      map.attributionControl.removeAttribution(BASES_ATTRIBUTION)
    }
    return
  }
  try {
    const bases = await store.ensureBases()
    if (!map || !isOn('bases')) return
    buildBases(bases)
    if (baseGroup && !map.hasLayer(baseGroup)) {
      baseGroup.addTo(map)
      map.attributionControl.addAttribution(BASES_ATTRIBUTION)
    }
    showPointBase()
  } catch {
    // The key shows the error and a button that calls this again.
  }
}

watch([mapReady, () => isOn('bases')], syncBasesLayer)

function openBase(id: string) {
  if (pointBase.value?.id === id) document.getElementById(pointHeadingId)?.focus()
  else selectPoint('bases', id, { focus: true })
}

/** Brings the selected base into view, opening its cluster if needed. */
function showPointBase() {
  const base = pointBase.value
  const marker = base ? baseMarkers.get(base.id) : undefined
  if (!map || !baseGroup || !marker || !map.hasLayer(baseGroup)) return
  const visible = baseGroup.getVisibleParent(marker) === marker && map.getBounds().contains(marker.getLatLng())
  if (!visible) baseGroup.zoomToShowLayer(marker)
}

watch(pointBase, async (base, previous) => {
  for (const changed of [base, previous]) {
    const marker = changed ? baseMarkers.get(changed.id) : undefined
    if (changed && marker) marker.setIcon(baseIconFor(changed))
  }
  baseGroup?.refreshClusters()
  showPointBase()
  if (base && pointFocusRequested.value) {
    pointFocusRequested.value = false
    await nextTick()
    document.getElementById(pointHeadingId)?.focus()
  }
})

function closePoint() {
  const fromBase = pointBase.value ? baseMarkers.get(pointBase.value.id) : undefined
  const fromStrike = pointStrike.value ? strikeMarkers.get(pointStrike.value.id) : undefined
  const group = fromBase ? baseGroup : strikeGroup
  const marker = fromBase ?? fromStrike
  selectPoint(fromBase ? 'bases' : 'strikes', null)
  // Back to the marker if it is on screen, otherwise to the map.
  const target = marker && group?.getVisibleParent(marker) === marker ? marker.getElement() : mapEl.value
  nextTick(() => target?.focus())
}

/* ---------- U.S. drone and air strikes layer ---------- */

const { data: strikeData, visible: visibleStrikes, ensure: ensureStrikes, attempt: strikesAttempt } = useStrikes()

let strikeGroup: MarkerClusterGroup | undefined
const strikeMarkers = new Map<string, L.Marker>()
const strikeByMarker = new Map<L.Layer, Strike>()

const pointStrike = computed(() => {
  if (point.value?.layer !== 'strikes' || !strikeData.value) return null
  return strikeData.value.strikes.find((s) => s.id === point.value!.id) ?? null
})

function clusterHasSelectedStrike(cluster: MarkerCluster) {
  const id = pointStrike.value?.id
  return !!id && cluster.getAllChildMarkers().some((m) => strikeByMarker.get(m)?.id === id)
}

function clusterStrikeCount(cluster: MarkerCluster) {
  return countStrikes(cluster.getAllChildMarkers().flatMap((m) => strikeByMarker.get(m) ?? []))
}

function buildStrikes(strikes: Strike[]) {
  if (!map || strikeGroup) return
  strikeGroup = new MarkerClusterGroup({
    iconCreateFunction: (cluster) => strikeClusterIconFor(clusterStrikeCount(cluster), clusterHasSelectedStrike(cluster)),
    clusterLabel: (cluster) => `${clusterStrikeCount(cluster)} reported U.S. strikes. Zoom in to see them.`,
    maxClusterRadius: 40,
    showCoverageOnHover: false,
    // Many strikes share a village's coordinates; they fan out at the closest zoom.
    spiderfyOnMaxZoom: true,
    // Keep a fanned-out cluster's count readable (the default fades it below contrast minimums).
    spiderfiedClusterOpacity: 0.9,
    chunkedLoading: true,
  })
  for (const strike of strikes) {
    const label = strikeLabel(strike)
    const marker = L.marker([strike.lat, strike.lng], {
      icon: strikeIconFor(strike, false),
      title: label,
      alt: label,
      riseOnHover: true,
    })
    marker.on('click', () => openStrike(strike.id))
    marker.on('keypress', (event) => isActivationKey(event) && openStrike(strike.id))
    strikeMarkers.set(strike.id, marker)
    strikeByMarker.set(marker, strike)
  }
  // Space only: markercluster already handles Enter (78 Sirte strikes share one point and need the fan).
  strikeGroup.on('clusterkeypress', (event) => strikeGroup && openClusterOnSpace(strikeGroup, event))
}

/** Puts the strikes in the chosen years on the map. */
function showVisibleStrikes() {
  if (!strikeGroup) return
  strikeGroup.clearLayers()
  strikeGroup.addLayers(visibleStrikes.value.flatMap((s) => strikeMarkers.get(s.id) ?? []))
}

/** Shows or hides the layer, loading the strikes the first time it is shown. */
async function syncStrikesLayer() {
  if (!map || !mapReady.value) return
  if (!isOn('strikes')) {
    if (strikeGroup && map.hasLayer(strikeGroup)) {
      map.removeLayer(strikeGroup)
      map.attributionControl.removeAttribution(STRIKES_ATTRIBUTION)
    }
    return
  }
  try {
    const data = await ensureStrikes()
    if (!map || !isOn('strikes')) return
    buildStrikes(data.strikes)
    if (strikeGroup && !map.hasLayer(strikeGroup)) {
      showVisibleStrikes()
      strikeGroup.addTo(map)
      map.attributionControl.addAttribution(STRIKES_ATTRIBUTION)
    }
    showPointStrike()
  } catch {
    // The key shows the error; switching the layer off and on again retries.
  }
}

watch([mapReady, () => isOn('strikes'), strikesAttempt], syncStrikesLayer)
watch(visibleStrikes, () => {
  if (strikeGroup && map?.hasLayer(strikeGroup)) showVisibleStrikes()
})

function openStrike(id: string) {
  if (pointStrike.value?.id === id) document.getElementById(pointHeadingId)?.focus()
  else selectPoint('strikes', id, { focus: true })
}

/** Brings the selected strike into view, opening its cluster if needed. */
function showPointStrike() {
  const strike = pointStrike.value
  const marker = strike ? strikeMarkers.get(strike.id) : undefined
  if (!map || !strikeGroup || !marker || !map.hasLayer(strikeGroup) || !strikeGroup.hasLayer(marker)) return
  const visible = strikeGroup.getVisibleParent(marker) === marker && map.getBounds().contains(marker.getLatLng())
  if (!visible) strikeGroup.zoomToShowLayer(marker)
}

watch(pointStrike, async (strike, previous) => {
  for (const changed of [strike, previous]) {
    const marker = changed ? strikeMarkers.get(changed.id) : undefined
    if (changed && marker) marker.setIcon(strikeIconFor(changed, changed.id === strike?.id))
  }
  strikeGroup?.refreshClusters()
  showPointStrike()
  if (strike && pointFocusRequested.value) {
    pointFocusRequested.value = false
    await nextTick()
    document.getElementById(pointHeadingId)?.focus()
  }
})

onMounted(async () => {
  map = L.map(mapEl.value!, {
    center: [20, 0],
    zoom: 2,
    minZoom: 2,
    maxZoom: 7,
    worldCopyJump: false,
    maxBounds: [
      [-75, -200],
      [85, 200],
    ],
    maxBoundsViscosity: 1,
    zoomSnap: 0.5,
  })
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>')
  map.attributionControl.addAttribution(
    'Boundaries: <a href="https://www.naturalearthdata.com/">Natural Earth</a>',
  )

  try {
    const [shapes, small] = await Promise.all([loadCountryShapes(), loadSmallCountries()])
    if (!map) return
    layer = L.geoJSON(shapes, {
      style: (f) => styleFor(f as CountryFeature),
      onEachFeature(f, path) {
        const feature = f as CountryFeature
        const code = feature.properties.iso2
        path.bindTooltip(tooltipFor(feature.properties.name, countFor(feature)), { sticky: true })
        if (!code) return
        path.on({
          click: () => emit('select', code),
          mouseover: () => (path as L.Path).setStyle({ weight: 2, color: '#334155' }),
          mouseout: () => layer?.resetStyle(path),
        })
      },
    }).addTo(map)
    // Chromium puts every clickable SVG path in the tab order, but a path has no name and ignores
    // Enter, so ~180 silent tab stops sat between the header and the country panel. Keyboard and
    // screen-reader users pick countries with the "Find a country" box instead.
    layer.eachLayer((l) => (l as L.Path).getElement()?.setAttribute('tabindex', '-1'))
    buildSmallCountries(small)
    focusSelected()
    mapReady.value = true
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Could not load the map.'
  }
})

/** Pans to the selected country, keeping it clear of the drawer on wide screens. */
function focusSelected() {
  if (!map || !layer || !props.selected) return
  const drawerWidth = countryPanelWidth()
  const padding = { paddingTopLeft: [40, 40] as L.PointTuple, paddingBottomRight: [drawerWidth + 40, 40] as L.PointTuple }

  const marker = smallMarkers.get(props.selected)
  if (marker) {
    // Small country: fly to it, then zoom in further only if it is still hidden in a cluster.
    const target = marker.getLatLng()
    map.once('moveend', () => {
      if (smallGroup && smallGroup.getVisibleParent(marker) !== marker) smallGroup.zoomToShowLayer(marker)
    })
    map.flyToBounds(L.latLngBounds(target, target), { ...padding, maxZoom: 6, duration: 0.6 })
    return
  }

  const match = layer.getLayers().find((l) => (l as L.Polygon & { feature: CountryFeature }).feature.properties.iso2 === props.selected)
  if (!match) return
  map.flyToBounds((match as L.Polygon).getBounds(), {
    ...padding,
    maxZoom: 5,
    duration: 0.6,
  })
}

watch(() => props.selected, focusSelected)

watch(
  () => [props.counts, props.selected],
  () => {
    if (!layer) return
    layer.setStyle((f) => styleFor(f as CountryFeature))
    layer.eachLayer((l) => {
      const path = l as L.Path & { feature: CountryFeature }
      path.setTooltipContent(tooltipFor(path.feature.properties.name, countFor(path.feature)))
    })
    refreshSmallCountries()
  },
)

onBeforeUnmount(() => {
  map?.remove()
  map = undefined
  smallGroup = undefined
  smallMarkers.clear()
  smallByMarker.clear()
  baseGroup = undefined
  baseMarkers.clear()
  baseByMarker.clear()
  strikeGroup = undefined
  strikeMarkers.clear()
  strikeByMarker.clear()
})
</script>

<style>
/* Small-country markers and their clusters (Leaflet adds these classes to its icon elements). */
.atlas-small-country {
  display: flex;
  align-items: center;
  justify-content: center;
}
.atlas-small-country span {
  /* Without this the span stays inline and draws as a thin bar instead of a dot. */
  display: block;
  width: 12px;
  height: 12px;
  border-radius: 9999px;
  border: 2px solid #ffffff;
  box-shadow: 0 0 0 1px rgb(15 23 42 / 0.45);
}
.atlas-small-country:hover span,
.atlas-small-country:focus-visible span {
  box-shadow: 0 0 0 2px #334155;
}
.atlas-small-country--selected span {
  width: 14px;
  height: 14px;
  box-shadow: 0 0 0 2.5px #0f172a;
}

.atlas-cluster span,
.atlas-cluster--legend {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  border: 2px solid #ffffff;
  box-shadow: 0 0 0 1px rgb(15 23 42 / 0.45), 0 1px 3px rgb(0 0 0 / 0.25);
  font-weight: 600;
  line-height: 1;
}
.atlas-cluster span {
  width: 30px;
  height: 30px;
  font-size: 12px;
}
.atlas-cluster:hover span,
.atlas-cluster:focus-visible span {
  box-shadow: 0 0 0 2px #334155, 0 1px 3px rgb(0 0 0 / 0.25);
}
.atlas-cluster--selected span {
  box-shadow: 0 0 0 2.5px #0f172a, 0 1px 3px rgb(0 0 0 / 0.25);
}
.atlas-cluster--legend {
  width: 20px;
  height: 20px;
  font-size: 10px;
  background: #e7e5e4;
  color: #1c1917;
}
/* Base markers: a square, filled for long-standing bases and outlined for newer or shared sites. */
.atlas-base {
  display: flex;
  align-items: center;
  justify-content: center;
}
.atlas-base span {
  display: block;
  width: 11px;
  height: 11px;
  border-radius: 2px;
  border: 2px solid #1d4ed8;
  box-shadow: 0 0 0 1.5px #ffffff, 0 0 0 2.5px rgb(15 23 42 / 0.35);
}
.atlas-base--persistent span {
  background: #1d4ed8;
}
.atlas-base--other span {
  background: #ffffff;
}
/* Historical bases: amber diamonds, so they differ from active bases in shape as well as color. */
.atlas-base--historical span {
  background: #b45309;
  border-color: #78350f;
  border-radius: 1px;
  transform: rotate(45deg);
}
.atlas-base:hover span,
.atlas-base:focus-visible span {
  box-shadow: 0 0 0 1.5px #ffffff, 0 0 0 3.5px #0f172a;
}
.atlas-base--selected span {
  width: 14px;
  height: 14px;
  box-shadow: 0 0 0 1.5px #ffffff, 0 0 0 4px #0f172a;
}
.atlas-base--legend {
  display: inline-flex;
  width: 20px;
}
.atlas-base-cluster span {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: #1d4ed8;
  color: #ffffff;
  border: 2px solid #ffffff;
  box-shadow: 0 0 0 1px rgb(15 23 42 / 0.45), 0 1px 3px rgb(0 0 0 / 0.25);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
}
.atlas-base-cluster:hover span,
.atlas-base-cluster:focus-visible span,
.atlas-base-cluster--selected span {
  box-shadow: 0 0 0 2.5px #0f172a, 0 1px 3px rgb(0 0 0 / 0.25);
}
/* Groups holding historical bases: amber when all are historical, plus a diamond badge either way. */
.atlas-base-cluster--historical span {
  background: #92400e;
}
.atlas-base-cluster--mixed span,
.atlas-base-cluster--historical span {
  position: relative;
}
.atlas-base-cluster--mixed span::after,
.atlas-base-cluster--historical span::after {
  content: '';
  position: absolute;
  top: -5px;
  right: -5px;
  width: 9px;
  height: 9px;
  background: #b45309;
  border: 1.5px solid #ffffff;
  box-shadow: 0 0 0 1px #78350f;
  transform: rotate(45deg);
}
.atlas-base-cluster--legend {
  display: inline-flex;
  width: 20px;
  justify-content: center;
}
.atlas-base-cluster--legend span {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  font-size: 10px;
}
/* Strike markers: translucent violet circles sized by reported deaths, so overlaps stay visible. */
.atlas-strike {
  display: flex;
  align-items: center;
  justify-content: center;
}
.atlas-strike span {
  display: block;
  border-radius: 9999px;
  background: rgb(109 40 217 / 0.55);
  border: 1.5px solid #4c1d95;
  box-shadow: 0 0 0 1px rgb(255 255 255 / 0.8);
}
.atlas-strike:hover span,
.atlas-strike:focus-visible span {
  box-shadow: 0 0 0 1px #ffffff, 0 0 0 3px #0f172a;
}
.atlas-strike--selected span {
  background: rgb(109 40 217 / 0.85);
  box-shadow: 0 0 0 1.5px #ffffff, 0 0 0 4px #0f172a;
}
.atlas-strike--legend {
  display: inline-flex;
  width: 20px;
}
.atlas-strike--legend span {
  width: 12px;
  height: 12px;
}
.atlas-strike-cluster span {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: 9999px;
  background: #6d28d9;
  color: #ffffff;
  border: 2px solid #ffffff;
  box-shadow: 0 0 0 1px rgb(15 23 42 / 0.45), 0 1px 3px rgb(0 0 0 / 0.25);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
}
.atlas-strike-cluster:hover span,
.atlas-strike-cluster:focus-visible span,
.atlas-strike-cluster--selected span {
  box-shadow: 0 0 0 2.5px #0f172a, 0 1px 3px rgb(0 0 0 / 0.25);
}
</style>
