const regionNames = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'code' })

/**
 * Every country code the atlas accepts in URLs and content: the 249 officially assigned
 * ISO 3166-1 alpha-2 codes, plus XK for Kosovo (user-assigned, but used by the EU, IMF and
 * Natural Earth). Historical codes such as SU, YU, DD and CS are deliberately excluded:
 * entries are filed under present-day countries. Territories with no code at all (e.g.
 * Somaliland, Northern Cyprus) appear on the map but cannot be selected.
 */
export const COUNTRY_CODES: readonly string[] = [
  'AD', 'AE', 'AF', 'AG', 'AI', 'AL', 'AM', 'AO', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AW', 'AX', 'AZ', 'BA', 'BB', 'BD', 'BE',
  'BF', 'BG', 'BH', 'BI', 'BJ', 'BL', 'BM', 'BN', 'BO', 'BQ', 'BR', 'BS', 'BT', 'BV', 'BW', 'BY', 'BZ', 'CA', 'CC', 'CD',
  'CF', 'CG', 'CH', 'CI', 'CK', 'CL', 'CM', 'CN', 'CO', 'CR', 'CU', 'CV', 'CW', 'CX', 'CY', 'CZ', 'DE', 'DJ', 'DK', 'DM',
  'DO', 'DZ', 'EC', 'EE', 'EG', 'EH', 'ER', 'ES', 'ET', 'FI', 'FJ', 'FK', 'FM', 'FO', 'FR', 'GA', 'GB', 'GD', 'GE', 'GF',
  'GG', 'GH', 'GI', 'GL', 'GM', 'GN', 'GP', 'GQ', 'GR', 'GS', 'GT', 'GU', 'GW', 'GY', 'HK', 'HM', 'HN', 'HR', 'HT', 'HU',
  'ID', 'IE', 'IL', 'IM', 'IN', 'IO', 'IQ', 'IR', 'IS', 'IT', 'JE', 'JM', 'JO', 'JP', 'KE', 'KG', 'KH', 'KI', 'KM', 'KN',
  'KP', 'KR', 'KW', 'KY', 'KZ', 'LA', 'LB', 'LC', 'LI', 'LK', 'LR', 'LS', 'LT', 'LU', 'LV', 'LY', 'MA', 'MC', 'MD', 'ME',
  'MF', 'MG', 'MH', 'MK', 'ML', 'MM', 'MN', 'MO', 'MP', 'MQ', 'MR', 'MS', 'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ', 'NA',
  'NC', 'NE', 'NF', 'NG', 'NI', 'NL', 'NO', 'NP', 'NR', 'NU', 'NZ', 'OM', 'PA', 'PE', 'PF', 'PG', 'PH', 'PK', 'PL', 'PM',
  'PN', 'PR', 'PS', 'PT', 'PW', 'PY', 'QA', 'RE', 'RO', 'RS', 'RU', 'RW', 'SA', 'SB', 'SC', 'SD', 'SE', 'SG', 'SH', 'SI',
  'SJ', 'SK', 'SL', 'SM', 'SN', 'SO', 'SR', 'SS', 'ST', 'SV', 'SX', 'SY', 'SZ', 'TC', 'TD', 'TF', 'TG', 'TH', 'TJ', 'TK',
  'TL', 'TM', 'TN', 'TO', 'TR', 'TT', 'TV', 'TW', 'TZ', 'UA', 'UG', 'UM', 'US', 'UY', 'UZ', 'VA', 'VC', 'VE', 'VG', 'VI',
  'VN', 'VU', 'WF', 'WS', 'XK', 'YE', 'YT', 'ZA', 'ZM', 'ZW',
]

const COUNTRY_SET = new Set(COUNTRY_CODES)

/** True for a supported, upper-case country code (see COUNTRY_CODES). */
export function isCountryCode(value: string): boolean {
  return COUNTRY_SET.has(value)
}

/** English display name for an ISO 3166-1 alpha-2 code, e.g. "IR" -> "Iran". */
export function countryName(code: string): string {
  try {
    return regionNames.of(code.toUpperCase()) ?? code
  } catch {
    return code
  }
}

/** Formats a partial date ("1953", "1953-08", "1953-08-19") for display. */
export function formatPartialDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  if (!year) return date
  if (!month) return String(year)
  const value = new Date(Date.UTC(year, month - 1, day ?? 1))
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'long',
    ...(day ? { day: 'numeric' } : {}),
    timeZone: 'UTC',
  }).format(value)
}

export function formatRange(start: string, end?: string): string {
  if (!end || end === start) return formatPartialDate(start)
  return `${formatPartialDate(start)} – ${formatPartialDate(end)}`
}

export function formatType(type: string): string {
  const label = type.replace(/-/g, ' ')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/**
 * Picks a random country for the "Random" button. Draws from countries with at least one
 * documented intervention, so the visitor always lands on a timeline with content, and skips
 * the country already open so a press always moves somewhere new. Falls back to every
 * supported country if nothing is documented yet.
 */
export function pickRandomCountry(
  counts: ReadonlyMap<string, number>,
  current: string | null = null,
  random: () => number = Math.random,
): string {
  const documented = COUNTRY_CODES.filter((code) => (counts.get(code) ?? 0) > 0)
  const pool = documented.length ? documented : COUNTRY_CODES
  const choices = pool.length > 1 ? pool.filter((code) => code !== current) : pool
  return choices[Math.min(Math.floor(random() * choices.length), choices.length - 1)]!
}
