/**
 * Optional point layers on the map. Each layer is off by default and is turned on from the "Layers"
 * group of the map key. Which layers are on lives in the URL (`?layers=bases`), so a link keeps them.
 *
 * To add a layer, add an entry here, render its markers in AtlasMap.vue in their own cluster group,
 * and add a detail component for its points (see `pointDetail` in AtlasMap.vue).
 */
import { defineAsyncComponent, type Component } from 'vue'

export interface MapLayer {
  /** Used in the URL: `?layers=<id>` and `?point=<id>:<item id>`. Lowercase letters only. */
  id: string
  /** Label of the layer's switch. */
  label: string
  /**
   * Optional controls shown under the switch while the layer is on, such as a date filter. They
   * read and write their own state.
   */
  controls?: Component
}

export const MAP_LAYERS: readonly MapLayer[] = [
  { id: 'bases', label: 'U.S. military bases' },
  {
    id: 'strikes',
    label: 'U.S. drone and air strikes',
    controls: defineAsyncComponent(() => import('@/components/StrikesControls.vue')),
  },
]

export const LAYER_IDS = new Set(MAP_LAYERS.map((layer) => layer.id))
