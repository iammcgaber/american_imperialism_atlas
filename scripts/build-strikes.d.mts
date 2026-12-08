// Types for the parts of build-strikes.mjs that tests import.
export function parseCsv(text: string): string[][]
export function toIsoDate(value: string): string | null
export function convertSheet(
  country: string,
  rows: string[][],
): { strikes: Array<Record<string, unknown>>; dropped: Record<string, number> }
export function assignIds<T extends { country: string; date: string; place: string | null; lat: number; lng: number }>(
  strikes: T[],
): Array<T & { id: string }>
export function outletName(value: string): string | null
export function presidentName(value: string): string | null
