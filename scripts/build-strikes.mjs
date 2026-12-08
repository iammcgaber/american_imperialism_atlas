// Builds public/data/us-strikes.json, the map's US strikes layer, from New America's
// "America's Counterterrorism Wars" databases. New America licenses its work CC BY 4.0:
// https://www.newamerica.org/creative-commons/ (credit and changes are recorded in THIRD_PARTY_NOTICES.md).
//
// Each country's database is a published Google Sheet. Download them as CSV:
//
//   sheet() { curl -sSL -o "/tmp/na-$1.csv" "https://docs.google.com/spreadsheets/d/$2/export?format=csv&gid=1682788061"; }
//   sheet PK 1nHZopMQpvDO1ETpMVP6ZJ22wk3fHRgB00sekIvqXB_c
//   sheet YE 1FfDiYexanNftBXipPorJhgRDo_L34lrqoyVhVFRc5pk
//   sheet SO 1Z4cue3_nMMTQMY18Zz8-Frz-02jfyKPgq-ioJMOujeU
//   sheet LY 1M3Z6jZiPGTqtnXGIuY73Ugcs2Bo-9cl0V7Z13ACK0AI
//   node scripts/build-strikes.mjs /tmp/na-PK.csv /tmp/na-YE.csv /tmp/na-SO.csv /tmp/na-LY.csv
//
// Kept: US drone and air strikes with coordinates. Dropped: ground raids, rows New America marks
// "remove" or "Insufficient Detail", strikes by other forces (the Libya sheet tracks every
// belligerent, and its helicopter strikes are all non-US), and rows without a date or coordinates.
// The script prints what it dropped.
//
// Deaths: New America splits each total into militants, civilians and people of unknown status. A
// blank part next to a recorded total means New America counts nobody in that group (in every sheet
// the blank parts' totals equal the sum of the other parts), so it is kept as null, shown as "none
// recorded". Ids are derived from the record (country, date, place, coordinates), not its position,
// so links to a strike survive a refresh of the data.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** The sheets in argument order, with New America's page for each. */
export const SOURCES = [
  { country: 'PK', url: 'https://www.newamerica.org/insights/americas-counterterrorism-wars/the-drone-war-in-pakistan/' },
  { country: 'YE', url: 'https://www.newamerica.org/insights/americas-counterterrorism-wars/the-war-in-yemen/' },
  { country: 'SO', url: 'https://www.newamerica.org/insights/americas-counterterrorism-wars/the-war-in-somalia/' },
  { country: 'LY', url: 'https://www.newamerica.org/insights/americas-counterterrorism-wars/the-war-in-libya/' },
]

/** Minimal RFC 4180 CSV parser (quoted fields, doubled quotes, newlines inside quotes). */
export function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += c
  }
  if (field !== '' || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

const clean = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const isBlank = (s) => ['', 'n/a', 'na', 'unknown', 'unclear', '-'].includes(clean(s).toLowerCase())

/** "7/4/2018" → "2018-07-04"; Excel serial days (the Libya sheet) → ISO date. */
export function toIsoDate(value) {
  const v = clean(value)
  let m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (m) return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`
  if (/^\d{5}$/.test(v)) return new Date(Date.UTC(1899, 11, 30) + Number(v) * 86_400_000).toISOString().slice(0, 10)
  m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? v : null
}

const num = (s) => {
  const n = Number(clean(s))
  return clean(s) === '' || !Number.isFinite(n) ? null : n
}
const range = (low, high) => {
  const lo = num(low)
  const hi = num(high)
  if (lo === null && hi === null) return null
  return [lo ?? hi, Math.max(lo ?? hi, hi ?? lo)]
}
const round = (n) => Math.round(n * 1e4) / 1e4

/** Whether a row is a drone or air strike. */
function isStrike(type, country) {
  const t = clean(type).toLowerCase()
  // The Pakistan sheet leaves the type blank for its CIA drone strikes (2004-2017).
  return t === 'drone or air strike' || (t === '' && country === 'PK')
}

/** President as a full name, from labels like "Trump (Term 1)" or "Obama". */
const PRESIDENTS = {
  bush: 'George W. Bush',
  obama: 'Barack Obama',
  'trump (term 1)': 'Donald Trump (first term)',
  'trump (term 2)': 'Donald Trump (second term)',
  biden: 'Joe Biden',
}
export function presidentName(value) {
  const key = clean(value).toLowerCase().replace(/\s*\(insufficient detail\)$/, '')
  return PRESIDENTS[key] ?? (clean(value) || null)
}

/** Outlet names, with bare schemes dropped and links reduced to their site's name. */
export function outletName(value) {
  const v = clean(value)
  // Bare schemes and stray URL tails ("00.html?xid=…") are pieces of links split across cells.
  if (isBlank(v) || /^https?:?\/*$/i.test(v) || /^\S*\.html?(\?\S*)?$/i.test(v)) return null
  if (/^https?:\/\//i.test(v)) {
    try {
      return new URL(v).hostname.replace(/^www\./, '')
    } catch {
      return null
    }
  }
  return v
}

/** 32-bit FNV-1a hash in base 36, used for stable ids. */
function hash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36).padStart(7, '0')
}

/**
 * Gives each strike an id built from what it records: `SO-20181025-<hash of place and coordinates>`.
 * Records identical in all of those get `-2`, `-3`… in the sheet's order.
 */
export function assignIds(strikes) {
  const seen = new Map()
  return strikes.map((s) => {
    const base = `${s.country}-${s.date.replaceAll('-', '')}-${hash(`${s.place ?? ''}|${s.lat}|${s.lng}`)}`
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    return { id: n === 1 ? base : `${base}-${n}`, ...s }
  })
}

/** Turns one sheet into strike records. Returns the kept records and a tally of dropped rows. */
export function convertSheet(country, rows) {
  const [header, ...body] = rows
  const col = (name) => header.indexOf(name)
  const get = (row, name) => (col(name) >= 0 ? row[col(name)] : '')
  const sourceCols = header.flatMap((h, i) => (/^source\d*$/i.test(h) ? [i] : []))
  const dropped = {}
  const drop = (why) => (dropped[why] = (dropped[why] ?? 0) + 1)
  const strikes = []
  for (const row of body) {
    if (row.every((cell) => clean(cell) === '' || cell === 'FALSE')) continue
    if (country === 'LY' && !clean(get(row, 'us_munitions')).startsWith('US')) {
      drop('not a US strike')
      continue
    }
    if (!isStrike(get(row, 'strike_type'), country)) {
      drop(`type "${clean(get(row, 'strike_type')) || 'blank'}"`)
      continue
    }
    const date = toIsoDate(get(row, 'date') || get(row, 'date_of_record'))
    if (!date) {
      drop('no date')
      continue
    }
    const lat = num(get(row, 'geo_lat'))
    const lng = num(get(row, 'geo_lon'))
    if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) {
      drop('no coordinates')
      continue
    }
    const place = [get(row, 'village'), get(row, 'region') || get(row, 'city_district')]
      .map(clean)
      .filter((p, i, all) => !isBlank(p) && all.indexOf(p) === i)
      .join(', ')
    const outlets = [...new Set(sourceCols.map((i) => outletName(row[i])).filter(Boolean))]
    const target = clean(get(row, 'target_organization_name'))
    strikes.push({
      country,
      date,
      place: place || null,
      lat: round(lat),
      lng: round(lng),
      strikes: num(get(row, 'strikes')) ?? num(get(row, 'individual_munitions')) ?? 1,
      president: presidentName(get(row, 'president_name')),
      killed: range(get(row, 'total_low'), get(row, 'total_high')),
      militants: range(get(row, 'militants_low'), get(row, 'militants_high')),
      civilians: range(get(row, 'civilians_low'), get(row, 'civilians_high')),
      unknown: range(get(row, 'unknown_low'), get(row, 'unknown_high')),
      target: isBlank(target) ? null : target,
      outlets,
    })
  }
  return { strikes, dropped }
}

function main() {
  const inputs = process.argv.slice(2)
  if (inputs.length !== SOURCES.length) {
    console.error('Usage: node scripts/build-strikes.mjs <PK.csv> <YE.csv> <SO.csv> <LY.csv>')
    process.exit(1)
  }
  const all = []
  SOURCES.forEach(({ country }, i) => {
    const { strikes, dropped } = convertSheet(country, parseCsv(readFileSync(inputs[i], 'utf8')))
    console.log(`${country}: kept ${strikes.length}; dropped`, dropped)
    all.push(...assignIds(strikes))
  })
  all.sort((a, b) => a.date.localeCompare(b.date) || a.country.localeCompare(b.country))
  const data = {
    source: 'New America, "America\'s Counterterrorism Wars"',
    license: 'CC BY 4.0',
    retrieved: new Date().toISOString().slice(0, 10),
    pages: Object.fromEntries(SOURCES.map((s) => [s.country, s.url])),
    strikes: all,
  }
  const out = fileURLToPath(new URL('../public/data/us-strikes.json', import.meta.url))
  writeFileSync(out, JSON.stringify(data) + '\n')
  const total = all.reduce((n, s) => n + s.strikes, 0)
  console.log(`Wrote ${all.length} records (${total} strikes) to ${out}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
