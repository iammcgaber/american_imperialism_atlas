/**
 * The "US strikes" map layer: one marker per reported US drone, air or helicopter strike, sized by
 * the reported death toll and clustered where they crowd together. Choosing a marker calls
 * `onSelect`; the map shows the strike in StrikeDetail.vue. Marker HTML holds no dataset text.
 */
import L from 'leaflet'
import { MarkerClusterGroup, type MarkerCluster } from 'leaflet.markercluster'
import { countryName } from '@/data/countries'
import { radiusFor, type Strike, type StrikeData } from '@/data/strikes'

export const STRIKES_ATTRIBUTION =
  'Strikes: <a href="https://www.newamerica.org/future-security/reports/americas-counterterrorism-wars/">New America</a>, ' +
  '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>'

export const KIND_LABEL: Record<Strike['kind'], string> = {
  'drone-or-air': 'Drone or air strike',
  helicopter: 'Helicopter strike',
}

export function formatStrikeDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

/** Short label used as the marker's accessible name and hover text. */
export function strikeLabel(strike: Strike): string {
  const where = strike.place ? `${strike.place}, ${countryName(strike.country)}` : countryName(strike.country)
  return `${KIND_LABEL[strike.kind]}, ${where}, ${formatStrikeDate(strike.date)}`
}

function iconFor(strike: Strike): L.DivIcon {
  const diameter = Math.round(radiusFor(strike) * 2)
  // The tappable area never drops below the 24px minimum target size.
  const size = Math.max(24, diameter)
  return L.divIcon({
    className: 'atlas-strike',
    html: `<span style="width:${diameter}px;height:${diameter}px"></span>`,
    iconSize: [size, size],
  })
}

function clusterIcon(cluster: MarkerCluster): L.DivIcon {
  const count = cluster.getChildCount()
  const size = count < 10 ? 28 : count < 100 ? 34 : 42
  return L.divIcon({
    className: 'atlas-strike-cluster',
    html: `<span>${count}</span>`,
    iconSize: [size, size],
  })
}

export interface StrikesLayer {
  /** Shows the strikes in the given list, replacing what was shown. */
  show(strikes: Strike[]): void
  remove(): void
}

export function createStrikesLayer(map: L.Map, data: StrikeData, onSelect: (strike: Strike) => void): StrikesLayer {
  const group = new MarkerClusterGroup({
    iconCreateFunction: clusterIcon,
    clusterLabel: (cluster: MarkerCluster) => `${cluster.getChildCount()} strikes. Zoom in to see them.`,
    maxClusterRadius: 40,
    showCoverageOnHover: false,
    spiderfyOnMaxZoom: true,
    chunkedLoading: true,
  })
  const markers = new Map<string, L.Marker>()
  for (const strike of data.strikes) {
    const label = strikeLabel(strike)
    const marker = L.marker([strike.lat, strike.lng], { icon: iconFor(strike), title: label, alt: label, riseOnHover: true })
    marker.on('click', () => onSelect(strike))
    markers.set(strike.id, marker)
  }
  group.addTo(map)
  map.attributionControl.addAttribution(STRIKES_ATTRIBUTION)

  return {
    show(strikes) {
      group.clearLayers()
      group.addLayers(strikes.flatMap((s) => markers.get(s.id) ?? []))
    },
    remove() {
      group.remove()
      map.attributionControl.removeAttribution(STRIKES_ATTRIBUTION)
    },
  }
}
