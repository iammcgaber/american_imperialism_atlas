const regionNames = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'code' })

export function isCountryCode(value: string): boolean {
  return /^[A-Za-z]{2}$/.test(value)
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
