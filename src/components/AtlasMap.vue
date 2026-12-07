<template>
  <div class="relative h-full w-full">
    <div ref="mapEl" class="h-full w-full" role="application" aria-label="World map of documented interventions" />

    <div
      v-if="loadError"
      class="absolute inset-0 flex items-center justify-center bg-surface-0/80 dark:bg-surface-950/80"
    >
      <Message severity="error">{{ loadError }}</Message>
    </div>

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
import { computed, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import L from 'leaflet'
import { MarkerClusterGroup, type ClusterEvent, type MarkerCluster } from 'leaflet.markercluster'
import { countryPanelWidth } from '@/layout'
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
const legendOpen = ref(false)

const mapEl = useTemplateRef<HTMLDivElement>('mapEl')
const loadError = ref<string | null>(null)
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
    smallMarkers.set(country.iso2, marker)
    smallByMarker.set(marker, country)
    return marker
  })
  smallGroup.addLayers(markers)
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
</style>
