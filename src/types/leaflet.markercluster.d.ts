// Types for leaflet.markercluster 2.x on Leaflet 1.9.
//
// The package ships its own types, but they are written against Leaflet 2.0's types, which differ
// from @types/leaflet for 1.9 (no LeafletMap, generic FeatureGroup, ...). tsconfig.app.json maps the
// module name to this file instead. It covers only what the app uses; drop it (and the `paths` entry)
// once the app moves to Leaflet 2.
import type * as L from 'leaflet'

export class MarkerCluster<M extends L.Layer = L.Marker> extends L.Marker {
  getChildCount(): number
  getAllChildMarkers(): M[]
  getBounds(): L.LatLngBounds
  zoomToBounds(options?: L.FitBoundsOptions): void
  spiderfy(): void
}

export interface MarkerClusterGroupOptions<M extends L.Layer = L.Marker> extends L.LayerOptions {
  maxClusterRadius?: number | ((zoom: number) => number)
  iconCreateFunction?: (cluster: MarkerCluster<M>) => L.Icon | L.DivIcon
  clusterLabel?: (cluster: MarkerCluster<M>) => string
  clusterPane?: string
  spiderfyOnEveryZoom?: boolean
  spiderfyOnMaxZoom?: boolean
  /** Opacity of a cluster while its markers are fanned out (default 0.3). */
  spiderfiedClusterOpacity?: number
  showCoverageOnHover?: boolean
  zoomToBoundsOnClick?: boolean
  singleMarkerMode?: boolean
  disableClusteringAtZoom?: number | null
  removeOutsideVisibleBounds?: boolean
  animate?: boolean
  animationDuration?: number
  chunkedLoading?: boolean
}

/** A pointer event on a cluster, fired on the group with a `cluster` prefix, like `clustermouseover`. */
export interface ClusterEvent<M extends L.Layer = L.Marker> extends L.LeafletMouseEvent {
  layer: MarkerCluster<M>
}

export class MarkerClusterGroup<M extends L.Layer = L.Marker> extends L.FeatureGroup {
  constructor(options?: MarkerClusterGroupOptions<M>)
  addLayers(layers: M[]): this
  removeLayers(layers: M[]): this
  getVisibleParent(layer: M): M | MarkerCluster<M> | null
  zoomToShowLayer(layer: M, callback?: () => void): void
  refreshClusters(layers?: M | M[]): this
  hasLayer(layer: L.Layer): boolean
}
