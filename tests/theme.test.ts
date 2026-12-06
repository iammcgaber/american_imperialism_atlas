import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { useTheme } from '@/composables/useTheme'

function throwingStorage(): Storage {
  const fail = () => {
    throw new DOMException('blocked', 'SecurityError')
  }
  return { getItem: fail, setItem: fail, removeItem: fail, clear: fail, key: fail, length: 0 }
}

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
    key: (i) => [...data.keys()][i] ?? null,
    get length() {
      return data.size
    },
  }
}

afterEach(() => {
  document.documentElement.classList.remove('app-dark')
  vi.restoreAllMocks()
})

describe('useTheme', () => {
  it('still works when storage throws on read and write', async () => {
    const { dark } = useTheme(throwingStorage())
    expect(dark.value).toBe(false)
    dark.value = true
    await nextTick()
    expect(document.documentElement.classList.contains('app-dark')).toBe(true)
  })

  it('works with no storage at all', () => {
    expect(() => useTheme(null)).not.toThrow()
  })

  it('falls back to the system preference when nothing is saved', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    expect(useTheme(memoryStorage()).dark.value).toBe(true)
  })

  it('restores and saves an explicit choice', async () => {
    const storage = memoryStorage({ 'atlas-theme': 'dark' })
    const { dark } = useTheme(storage)
    expect(dark.value).toBe(true)
    dark.value = false
    await nextTick()
    expect(storage.getItem('atlas-theme')).toBe('light')
  })
})
