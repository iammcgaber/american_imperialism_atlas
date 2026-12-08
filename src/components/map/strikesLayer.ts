/**
 * Marker helpers for the "U.S. drone and air strikes" layer: one marker per reported strike,
 * sized by the reported death toll. Marker HTML holds no text from the dataset; names go in
 * attributes Leaflet escapes.
 */
import L from 'leaflet'
import type { MarkerCluster } from 'leaflet.markercluster'
import { countryName } from '@/data/countries'
import { radiusFor, type Strike } from '@/data/strikes'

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

/** The marker's accessible name and hover text. */
export function strikeLabel(strike: Strike): string {
  const where = strike.place ? `${strike.place}, ${countryName(strike.country)}` : countryName(strike.country)
  return `${KIND_LABEL[strike.kind]}, ${where}, ${formatStrikeDate(strike.date)}`
}

export function strikeIconFor(strike: Strike, selected: boolean): L.DivIcon {
  const diameter = Math.round(radiusFor(strike) * 2)
  // The tappable area never drops below the 24px minimum target size.
  const size = Math.max(24, diameter)
  return L.divIcon({
    className: `atlas-strike${selected ? ' atlas-strike--selected' : ''}`,
    html: `<span style="width:${diameter}px;height:${diameter}px"></span>`,
    iconSize: [size, size],
  })
}

export function strikeClusterIconFor(cluster: MarkerCluster, selected: boolean): L.DivIcon {
  const count = cluster.getChildCount()
  const size = count < 10 ? 28 : count < 100 ? 34 : 42
  return L.divIcon({
    className: `atlas-strike-cluster${selected ? ' atlas-strike-cluster--selected' : ''}`,
    html: `<span>${count}</span>`,
    iconSize: [size, size],
  })
}
