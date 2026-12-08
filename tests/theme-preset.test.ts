import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { presetComponents } from '@/theme'

// Both are direct dependencies, so pnpm links them at the top of node_modules.
const modules = resolve(import.meta.dirname, '../node_modules')
const primevueDir = join(modules, 'primevue')
const auraDir = join(modules, '@primeuix/themes/dist/aura')

/** PrimeVue components the auto-import resolver registered for our templates. */
function usedComponents(): string[] {
  const dts = readFileSync(resolve(import.meta.dirname, '../components.d.ts'), 'utf8')
  return [...dts.matchAll(/import\('primevue\/([a-z]+)'\)/g)].map((m) => m[1]!)
}

/** A component plus every PrimeVue component it imports and renders, recursively. */
function withInternals(name: string, seen = new Set<string>()): Set<string> {
  if (seen.has(name)) return seen
  seen.add(name)
  const file = join(primevueDir, name, 'index.mjs')
  if (!existsSync(file)) return seen
  for (const [, dep] of readFileSync(file, 'utf8').matchAll(/from ['"]primevue\/([a-z]+)['"]/g)) {
    withInternals(dep!, seen)
  }
  return seen
}

/** Only components that Aura ships tokens for need to be in the preset. */
const hasAuraTokens = (name: string) => existsSync(join(auraDir, name, 'index.mjs'))

describe('atlas theme preset', () => {
  it('finds the PrimeVue components used in templates', () => {
    expect(usedComponents()).toContain('button')
    expect(hasAuraTokens('button')).toBe(true)
  })

  it('has design tokens for every PrimeVue component the app renders', () => {
    const needed = new Set<string>()
    for (const name of usedComponents()) for (const c of withInternals(name)) if (hasAuraTokens(c)) needed.add(c)
    const missing = [...needed].filter((c) => !(c in presetComponents)).sort()
    expect(missing, 'add these to presetComponents in src/theme.ts').toEqual([])
  })
})
