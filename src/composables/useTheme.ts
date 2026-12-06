import { ref, watchEffect, type Ref } from 'vue'

const STORAGE_KEY = 'atlas-theme'

type Theme = 'light' | 'dark'

function safeStorage(): Storage | null {
  // Even reading `window.localStorage` throws a SecurityError when storage is blocked.
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function readSaved(storage: Storage | null): Theme | null {
  try {
    const value = storage?.getItem(STORAGE_KEY)
    return value === 'dark' || value === 'light' ? value : null
  } catch {
    return null
  }
}

function systemPrefersDark(): boolean {
  try {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  } catch {
    return false
  }
}

/**
 * Dark-mode state. Persisting the choice is best-effort: if storage is blocked or full, the app
 * still loads and follows the system preference.
 */
export function useTheme(storage: Storage | null = safeStorage()): { dark: Ref<boolean> } {
  const saved = readSaved(storage)
  const dark = ref(saved ? saved === 'dark' : systemPrefersDark())
  let initial = true

  watchEffect(() => {
    document.documentElement.classList.toggle('app-dark', dark.value)
    // Only remember an explicit choice, so the system preference keeps applying until then.
    if (initial) {
      initial = false
      return
    }
    try {
      storage?.setItem(STORAGE_KEY, dark.value ? 'dark' : 'light')
    } catch {
      // QuotaExceededError or SecurityError: keep the in-memory choice only.
    }
  })

  return { dark }
}
