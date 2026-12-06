/**
 * Width of the country panel at each screen size. Phones get the full width; on tablets the panel stays
 * narrow enough to leave room for the map, and widens a little on larger screens. Keep the classes in
 * CountryDrawer.vue in step with these numbers.
 */
export const COUNTRY_PANEL_REM = { md: 24, lg: 30 } as const

/** The panel's width in pixels for the current viewport, or 0 when it covers the whole screen. */
export function countryPanelWidth(): number {
  if (window.matchMedia('(min-width: 1024px)').matches) return COUNTRY_PANEL_REM.lg * 16
  if (window.matchMedia('(min-width: 768px)').matches) return COUNTRY_PANEL_REM.md * 16
  return 0
}
