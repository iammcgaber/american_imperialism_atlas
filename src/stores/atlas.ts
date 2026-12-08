import { defineStore } from 'pinia'
import { computed, ref, shallowReactive } from 'vue'
import { countByCountry, interventionIndex, loadCountry } from '@/data/content'
import { loadBases } from '@/data/bases'
import type { InterventionDocument, MilitaryBase } from '@/data/types'

type LoadState = 'idle' | 'loading' | 'loaded' | 'error'

export const useAtlasStore = defineStore('atlas', () => {
  const index = interventionIndex
  const countsByCountry = computed(() => countByCountry(index))

  /** Loaded country details, cached by alpha-2 code. */
  const details = shallowReactive(new Map<string, InterventionDocument[]>())
  const status = shallowReactive(new Map<string, LoadState>())
  const lastError = ref<string | null>(null)

  async function ensureCountry(code: string): Promise<InterventionDocument[]> {
    const key = code.toUpperCase()
    const cached = details.get(key)
    if (cached) return cached
    status.set(key, 'loading')
    try {
      const docs = await loadCountry(key)
      details.set(key, docs)
      status.set(key, 'loaded')
      return docs
    } catch (error) {
      status.set(key, 'error')
      lastError.value = error instanceof Error ? error.message : String(error)
      throw error
    }
  }

  /** Every base, loaded on first use (the bases layer or a country's base list). */
  const bases = ref<MilitaryBase[]>([])
  const basesStatus = ref<LoadState>('idle')

  async function ensureBases(): Promise<MilitaryBase[]> {
    if (basesStatus.value === 'loaded') return bases.value
    basesStatus.value = 'loading'
    try {
      bases.value = await loadBases()
      basesStatus.value = 'loaded'
    } catch (error) {
      basesStatus.value = 'error'
      lastError.value = error instanceof Error ? error.message : String(error)
      throw error
    }
    return bases.value
  }

  return { index, countsByCountry, details, status, lastError, ensureCountry, bases, basesStatus, ensureBases }
})
