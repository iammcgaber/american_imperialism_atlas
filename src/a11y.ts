/** Element ids that focus management relies on across components. */
export const COUNTRY_SEARCH_ID = 'country-search'
export const COUNTRY_DRAWER_TITLE_ID = 'country-drawer-title'

/** Focuses the "Find a country" box, the fallback when focus would otherwise be lost. */
export function focusCountrySearch(): void {
  document.getElementById(COUNTRY_SEARCH_ID)?.focus()
}
