<template>
  <div class="relative h-full w-full">
    <div ref="mapEl" class="h-full w-full" role="application" aria-label="World map of documented interventions" />

    <div
      v-if="loadError"
      class="absolute inset-0 flex items-center justify-center bg-surface-0/80 dark:bg-surface-950/80"
    >
      <Message severity="error">{{ loadError }}</Message>
    </div>

    <div
      class="absolute bottom-6 left-3 z-[1000] rounded-md border border-surface-200 bg-surface-0/95 p-3 text-xs shadow-sm dark:border-surface-700 dark:bg-surface-900/95"
    >
      <p class="mb-2 font-semibold">Documented interventions</p>
      <ul class="flex flex-col gap-1">
        <li v-for="(item, i) in legend" :key="i" class="flex items-center gap-2">
          <span class="inline-block h-3 w-5 rounded-sm border border-black/10" :style="{ background: item.color }" />
          {{ item.label }}
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import L from 'leaflet'
import { COUNT_BUCKETS, bucketFor, loadCountryShapes, type CountryFeature } from '@/data/geo'

const props = defineProps<{
  counts: Map<string, number>
  selected?: string | null
}>()

const emit = defineEmits<{ select: [code: string] }>()

// Sequential palette, light to dark. Bucket 0 = nothing documented yet.
const PALETTE = ['#e7e5e4', '#fde68a', '#f59e0b', '#c2410c', '#7f1d1d']

const legend = computed(() =>
  COUNT_BUCKETS.map((min, i) => {
    const next = COUNT_BUCKETS[i + 1]
    const label = i === 0 ? 'None yet' : next === undefined ? `${min}+` : next - 1 === min ? `${min}` : `${min}–${next - 1}`
    return { color: PALETTE[i], label }
  }),
)

const mapEl = useTemplateRef<HTMLDivElement>('mapEl')
const loadError = ref<string | null>(null)
let map: L.Map | undefined
let layer: L.GeoJSON | undefined

function countFor(feature?: CountryFeature) {
  const code = feature?.properties.iso2
  return code ? (props.counts.get(code) ?? 0) : 0
}

function styleFor(feature?: CountryFeature): L.PathOptions {
  const isSelected = !!feature?.properties.iso2 && feature.properties.iso2 === props.selected
  return {
    fillColor: PALETTE[bucketFor(countFor(feature))],
    fillOpacity: 1,
    color: isSelected ? '#0f172a' : '#ffffff',
    weight: isSelected ? 2.5 : 0.75,
  }
}

function tooltipFor(feature: CountryFeature): HTMLElement {
  const count = countFor(feature)
  const el = document.createElement('div')
  const name = document.createElement('strong')
  name.textContent = feature.properties.name
  el.append(name, document.createElement('br'), count === 1 ? '1 intervention' : `${count} interventions`)
  return el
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
    const shapes = await loadCountryShapes()
    if (!map) return
    layer = L.geoJSON(shapes, {
      style: (f) => styleFor(f as CountryFeature),
      onEachFeature(f, path) {
        const feature = f as CountryFeature
        const code = feature.properties.iso2
        path.bindTooltip(tooltipFor(feature), { sticky: true })
        if (!code) return
        path.on({
          click: () => emit('select', code),
          mouseover: () => (path as L.Path).setStyle({ weight: 2, color: '#334155' }),
          mouseout: () => layer?.resetStyle(path),
        })
      },
    }).addTo(map)
    focusSelected()
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Could not load the map.'
  }
})

/** Pans to the selected country, keeping it clear of the drawer on wide screens. */
function focusSelected() {
  if (!map || !layer || !props.selected) return
  const match = layer.getLayers().find((l) => (l as L.Polygon & { feature: CountryFeature }).feature.properties.iso2 === props.selected)
  if (!match) return
  const drawerWidth = window.matchMedia('(min-width: 768px)').matches ? 34 * 16 : 0
  map.flyToBounds((match as L.Polygon).getBounds(), {
    paddingTopLeft: [40, 40],
    paddingBottomRight: [drawerWidth + 40, 40],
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
      path.setTooltipContent(tooltipFor(path.feature))
    })
  },
)

onBeforeUnmount(() => {
  map?.remove()
  map = undefined
})
</script>
