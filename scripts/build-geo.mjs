// Builds public/geo/countries-110m.json from Natural Earth's 1:110m Admin 0 Countries GeoJSON.
// Natural Earth is public domain: https://www.naturalearthdata.com/about/terms-of-use/
//
// Usage:
//   curl -sSLo /tmp/ne_110m.geojson \
//     https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_admin_0_countries.geojson
//   node scripts/build-geo.mjs /tmp/ne_110m.geojson
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const input = process.argv[2]
if (!input) {
  console.error('Usage: node scripts/build-geo.mjs <ne_110m_admin_0_countries.geojson>')
  process.exit(1)
}

const output = fileURLToPath(new URL('../public/geo/countries-110m.json', import.meta.url))
const source = JSON.parse(readFileSync(input, 'utf8'))

// Prefer Natural Earth's "EH" code fields: the plain ISO fields use "-99" for France, Norway and
// Kosovo and "CN-TW" for Taiwan. Features with no valid code (Somaliland, N. Cyprus) keep null.
const code = (pattern, ...values) => values.find((v) => typeof v === 'string' && pattern.test(v)) ?? null
const round = (n) => Math.round(n * 1000) / 1000
const roundCoords = (c) => (typeof c[0] === 'number' ? c.map(round) : c.map(roundCoords))

const features = source.features.map((f) => {
  const p = f.properties
  return {
    type: 'Feature',
    properties: {
      iso2: code(/^[A-Z]{2}$/, p.ISO_A2_EH, p.ISO_A2),
      iso3: code(/^[A-Z]{3}$/, p.ISO_A3_EH, p.ISO_A3, p.ADM0_A3),
      name: p.NAME,
    },
    geometry: { type: f.geometry.type, coordinates: roundCoords(f.geometry.coordinates) },
  }
})

writeFileSync(output, JSON.stringify({ type: 'FeatureCollection', features }))
console.log(`Wrote ${features.length} features to ${output}`)
