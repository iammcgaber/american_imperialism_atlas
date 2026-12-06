// Builds the map data in public/geo/ from Natural Earth's Admin 0 Countries GeoJSON.
// Natural Earth is public domain: https://www.naturalearthdata.com/about/terms-of-use/
//
//   countries-110m.json    Country shapes for the choropleth (1:110m).
//   small-countries.json   One point per country that the 1:110m shapes leave out or draw too small
//                          to see or click (taken from the more detailed 1:50m data). The map shows
//                          these as markers that cluster where they crowd together.
//
// Usage:
//   base=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson
//   curl -sSLo /tmp/ne_110m.geojson "$base/ne_110m_admin_0_countries.geojson"
//   curl -sSLo /tmp/ne_50m.geojson "$base/ne_50m_admin_0_countries.geojson"
//   node scripts/build-geo.mjs /tmp/ne_110m.geojson /tmp/ne_50m.geojson
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Countries smaller than this get a marker even when the 1:110m data has a shape for them. */
const SMALL_AREA_KM2 = 15_000

const [input110, input50] = process.argv.slice(2)
if (!input110 || !input50) {
  console.error('Usage: node scripts/build-geo.mjs <ne_110m_admin_0_countries.geojson> <ne_50m_admin_0_countries.geojson>')
  process.exit(1)
}

const outFile = (name) => fileURLToPath(new URL(`../public/geo/${name}`, import.meta.url))
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))

// Prefer Natural Earth's "EH" code fields: the plain ISO fields use "-99" for France, Norway and
// Kosovo and "CN-TW" for Taiwan. Features with no valid code (Somaliland, N. Cyprus) keep null.
const code = (pattern, ...values) => values.find((v) => typeof v === 'string' && pattern.test(v)) ?? null
const iso2Of = (p) => code(/^[A-Z]{2}$/, p.ISO_A2_EH, p.ISO_A2)
const iso3Of = (p) => code(/^[A-Z]{3}$/, p.ISO_A3_EH, p.ISO_A3, p.ADM0_A3)
const round = (n) => Math.round(n * 1000) / 1000
const roundCoords = (c) => (typeof c[0] === 'number' ? c.map(round) : c.map(roundCoords))

// Spherical polygon area (Chamberlain & Duquette), good enough to rank countries by size.
const EARTH_RADIUS_KM = 6371.0088
const rad = (deg) => (deg * Math.PI) / 180
function ringArea(ring) {
  let sum = 0
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i]
    const [x2, y2] = ring[i + 1]
    sum += rad(x2 - x1) * (2 + Math.sin(rad(y1)) + Math.sin(rad(y2)))
  }
  return Math.abs((sum * EARTH_RADIUS_KM * EARTH_RADIUS_KM) / 2)
}
function areaKm2(geometry) {
  const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates]
  return polygons.reduce(
    (total, [outer, ...holes]) => total + ringArea(outer) - holes.reduce((h, ring) => h + ringArea(ring), 0),
    0,
  )
}

// 1. Shapes, 1:110m.
const source110 = read(input110)
const features = source110.features.map((f) => {
  const p = f.properties
  return {
    type: 'Feature',
    properties: { iso2: iso2Of(p), iso3: iso3Of(p), name: p.NAME },
    geometry: { type: f.geometry.type, coordinates: roundCoords(f.geometry.coordinates) },
  }
})
writeFileSync(outFile('countries-110m.json'), JSON.stringify({ type: 'FeatureCollection', features }))
console.log(`Wrote ${features.length} shapes to public/geo/countries-110m.json`)

// 2. Small countries, from 1:50m. A code can have several 110m shapes (Australia and its
// small island territories share "AU"); it only counts as small if all of them together are.
const shapeArea = new Map()
for (const f of source110.features) {
  const iso2 = iso2Of(f.properties)
  if (iso2) shapeArea.set(iso2, (shapeArea.get(iso2) ?? 0) + areaKm2(f.geometry))
}

const small = []
for (const f of read(input50).features) {
  const p = f.properties
  const iso2 = iso2Of(p)
  if (!iso2) continue
  const drawnArea = shapeArea.get(iso2)
  const missing = drawnArea === undefined
  if (!missing && drawnArea >= SMALL_AREA_KM2) continue
  if (small.some((c) => c.iso2 === iso2)) continue
  // LABEL_X/LABEL_Y is Natural Earth's hand-placed label point: on land, unlike a centroid.
  small.push({ iso2, iso3: iso3Of(p), name: p.NAME, lat: round(p.LABEL_Y), lng: round(p.LABEL_X), missing })
}
small.sort((a, b) => a.name.localeCompare(b.name, 'en'))
writeFileSync(outFile('small-countries.json'), JSON.stringify(small))
console.log(
  `Wrote ${small.length} small countries to public/geo/small-countries.json ` +
    `(${small.filter((c) => c.missing).length} with no 1:110m shape)`,
)
