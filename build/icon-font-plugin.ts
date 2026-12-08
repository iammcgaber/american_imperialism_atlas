/**
 * Switches the PrimeIcons font from `font-display: block` to `swap`.
 *
 * primeicons.css ships with `block`, which hides text set in the icon font until the font has
 * downloaded, and Lighthouse flags it ("Font display"). With `swap` the page renders at once and
 * the icons appear as soon as the font arrives. Icons are drawn from private-use code points, so
 * before then they are blank rather than showing the wrong glyph.
 */
import type { Plugin } from 'vite'

const PRIMEICONS_CSS = /[\\/]primeicons[\\/]primeicons\.css$/

export function swapIconFontDisplay(css: string): string {
  return css.replace(/font-display:\s*block/g, 'font-display: swap')
}

export function iconFontDisplayPlugin(): Plugin {
  return {
    name: 'atlas-icon-font-display',
    enforce: 'pre',
    transform(code, id) {
      if (!PRIMEICONS_CSS.test(id.split('?')[0]!)) return null
      return { code: swapIconFontDisplay(code), map: null }
    },
  }
}
