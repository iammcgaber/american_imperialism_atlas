import type { Source } from './types'

/** "Owen, Taylor" -> "Taylor Owen", joined with commas and "and". */
export function formatNames(names: string[]): string {
  const display = names.map((name) => name.split(',').map((part) => part.trim()).reverse().join(' '))
  return display.length > 1 ? `${display.slice(0, -1).join(', ')} and ${display.at(-1)}` : display[0]!
}

/** The text after a source's title: container, publisher and year, without repeats. */
export function sourceDetails(source: Source): string {
  const parts = [source.container, source.publisher, source.date?.slice(0, 4)].filter(
    (part, index, all) => part && all.indexOf(part) === index,
  )
  return parts.length ? `. ${parts.join(', ')}.` : '.'
}
