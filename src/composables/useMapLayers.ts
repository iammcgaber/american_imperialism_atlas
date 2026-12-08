import { computed, ref } from 'vue'
import { useRoute, useRouter, type LocationQuery } from 'vue-router'
import { LAYER_IDS } from '@/data/map-layers'

/** Layer ids in a `layers` query value, known ids only, in registry order and without repeats. */
export function parseLayers(value: LocationQuery[string] | undefined): string[] {
  const raw = (Array.isArray(value) ? value.join(',') : (value ?? '')).split(',')
  return [...LAYER_IDS].filter((id) => raw.includes(id))
}

/** A selected point, from `?point=<layer>:<id>`, when its layer is known. */
export function parsePoint(value: LocationQuery[string] | undefined): { layer: string; id: string } | null {
  const text = Array.isArray(value) ? value[0] : value
  const match = typeof text === 'string' ? /^([a-z]+):([A-Za-z0-9-]+)$/.exec(text) : null
  return match && LAYER_IDS.has(match[1]!) ? { layer: match[1]!, id: match[2]! } : null
}

/** The query with `layers` and `point` set, dropping keys that become empty. */
export function withLayers(query: LocationQuery, layers: string[], point: string | null): LocationQuery {
  const next: LocationQuery = { ...query }
  delete next.layers
  delete next.point
  if (layers.length) next.layers = layers.join(',')
  if (point) next.point = point
  return next
}

/**
 * Set when a point is picked by a click or key press, so the map moves focus to its details once
 * they show. The map clears it. Points opened from a shared link leave focus where it is.
 */
export const pointFocusRequested = ref(false)

/**
 * Which optional map layers are on, and which point is selected, kept in the URL so a shared link
 * shows the same map. Changes replace the history entry rather than adding one.
 */
export function useMapLayers() {
  const route = useRoute()
  const router = useRouter()

  const active = computed(() => parseLayers(route.query.layers))
  const point = computed(() => {
    const selected = parsePoint(route.query.point)
    return selected && active.value.includes(selected.layer) ? selected : null
  })

  const isOn = (id: string) => active.value.includes(id)

  function update(layers: string[], selected: string | null) {
    return router.replace({ query: withLayers(route.query, layers, selected) })
  }

  function setLayer(id: string, on: boolean) {
    const layers = on ? [...new Set([...active.value, id])] : active.value.filter((layer) => layer !== id)
    const keep = point.value && layers.includes(point.value.layer) ? `${point.value.layer}:${point.value.id}` : null
    return update(parseLayers(layers.join(',')), keep)
  }

  /**
   * Selects a point, turning its layer on if needed. `null` clears the selection. With `focus`,
   * focus moves to the point's details once they show.
   */
  function selectPoint(layer: string, id: string | null, { focus = false } = {}) {
    pointFocusRequested.value = focus && id !== null
    const layers = id ? parseLayers([...active.value, layer].join(',')) : active.value
    return update(layers, id ? `${layer}:${id}` : null)
  }

  return { active, point, isOn, setLayer, selectPoint }
}

/** The map-layer part of a query, to carry over when moving between map pages (countries, events). */
export function mapQuery(query: LocationQuery): LocationQuery {
  return withLayers({}, parseLayers(query.layers), parsePoint(query.point) ? String(query.point) : null)
}
