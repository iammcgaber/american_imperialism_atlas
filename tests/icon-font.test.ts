import { describe, expect, it } from 'vitest'
import { swapIconFontDisplay } from '../build/icon-font-plugin'

describe('swapIconFontDisplay', () => {
  it('turns block font display into swap', () => {
    const css = '@font-face {\n    font-family: "primeicons";\n    font-display: block;\n}'
    expect(swapIconFontDisplay(css)).toContain('font-display: swap;')
    expect(swapIconFontDisplay(css)).not.toContain('block')
  })

  it('leaves other CSS alone', () => {
    const css = '.pi { display: inline-block; }'
    expect(swapIconFontDisplay(css)).toBe(css)
  })
})
